import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AppConfig } from '../config/app-config.service.js';
import type { BlockchainTransaction } from '../generated/prisma/client.js';
import { markSettled, rollbackTrade } from '../exchange/trade-lifecycle.js';

const SUBMITTED_GIVE_UP_MS = 6 * 60_000; // tx timebound is 5 min; past this it can no longer land.

/**
 * Lifecycle: PREPARED → AWAITING_SIGNATURE → SUBMITTED → CONFIRMED | FAILED | EXPIRED.
 * A transaction is CONFIRMED only when the ledger reports SUCCESS for its hash. Nothing else sets it.
 */
@Injectable()
export class TransactionsService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(TransactionsService.name);
  private timer?: NodeJS.Timeout;
  private sweeping = false;

  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly config: AppConfig, private readonly notifications: NotificationsService) {}

  onModuleInit() {
    if (this.config.get('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => void this.sweep(), 5000);
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  async sweep() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      const open = await this.prisma.blockchainTransaction.findMany({ where: { status: { in: ['SUBMITTED', 'AWAITING_SIGNATURE'] } }, take: 50 });
      for (const tx of open) await this.reconcile(tx).catch((e) => this.log.warn(`reconcile ${tx.id}: ${e instanceof Error ? e.message : e}`));
    } finally { this.sweeping = false; }
  }

  /** Accepts a wallet-signed envelope only if it is exactly the transaction we prepared, for the same account. */
  async submitSigned(userId: string, id: string, signedXdr: string) {
    const rec = await this.prisma.blockchainTransaction.findFirst({ where: { id, userId } });
    if (!rec) throw new NotFoundException({ code: 'TRANSACTION_NOT_FOUND', message: 'Transaction not found.' });
    if (rec.transactionType !== 'SUBSCRIPTION') throw new ForbiddenException({ code: 'NOT_USER_SUBMITTABLE', message: 'This transaction is submitted by the platform after all parties sign.' });
    if (rec.status === 'SUBMITTED' || rec.status === 'CONFIRMED') return rec; // idempotent
    if (rec.status !== 'AWAITING_SIGNATURE') throw new ConflictException({ code: 'INVALID_STATE', message: `Transaction is ${rec.status}.` });
    if (rec.expiresAt && rec.expiresAt < new Date()) {
      await this.finish(rec, 'EXPIRED', 'EXPIRED', 'The signing window expired. Start again.');
      throw new ConflictException({ code: 'TRANSACTION_EXPIRED', message: 'The signing window expired. Start again.' });
    }
    if (rec.preparedXdr?.startsWith('{')) return this.submitPasskey(rec, signedXdr);
    let signed;
    try { signed = this.stellar.parseSigned(signedXdr); } catch { throw new BadRequestException({ code: 'INVALID_XDR', message: 'The signed transaction could not be read.' }); }
    const prepared = this.stellar.parseSigned(rec.preparedXdr!);
    if (Buffer.from(signed.hash()).toString('hex') !== Buffer.from(prepared.hash()).toString('hex')) {
      throw new ForbiddenException({ code: 'TRANSACTION_MISMATCH', message: 'The signed transaction does not match the prepared one.' });
    }
    if (!signed.signatures.length) throw new BadRequestException({ code: 'UNSIGNED', message: 'The transaction carries no signature.' });
    const sent = await this.stellar.submit(signed);
    if (sent.status === 'ERROR' || sent.status === 'TRY_AGAIN_LATER') {
      await this.finish(rec, 'FAILED', 'SUBMIT_REJECTED', 'The network rejected the transaction.');
      throw new BadRequestException({ code: 'SUBMIT_REJECTED', message: 'The network rejected the transaction.' });
    }
    return this.prisma.blockchainTransaction.update({ where: { id }, data: { status: 'SUBMITTED', transactionHash: sent.hash, submittedAt: new Date() } });
  }

  /** Passkey wallet: the "signed XDR" is the authorisation entry signed by the passkey. The platform sources and pays the transaction. */
  private async submitPasskey(rec: BlockchainTransaction, signedEntry: string) {
    const prep = JSON.parse(rec.preparedXdr!) as { entry: string };
    if (!this.stellar.verifyPasskeyEntry(prep.entry, signedEntry, rec.walletAddress!)) {
      throw new ForbiddenException({ code: 'TRANSACTION_MISMATCH', message: 'The signed authorisation does not match the prepared transaction.' });
    }
    const sub = await this.prisma.subscription.findFirst({ where: { transactionId: rec.id } });
    if (!sub) throw new NotFoundException({ code: 'TRANSACTION_NOT_FOUND', message: 'Subscription not found.' });
    let hash: string;
    try {
      hash = await this.stellar.invokeWithEntries(rec.contractId!, 'subscribe', [this.stellar.addr(rec.walletAddress!), this.stellar.i128(sub.quantity)], [signedEntry]);
    } catch (e) {
      if ((e as { response?: { code?: string } })?.response?.code === 'PASSKEY_AUTH_REJECTED') throw e;
      await this.finish(rec, 'FAILED', 'SUBMIT_REJECTED', 'The network rejected the transaction.');
      throw new BadRequestException({ code: 'SUBMIT_REJECTED', message: 'The network rejected the transaction.' });
    }
    return this.prisma.blockchainTransaction.update({ where: { id: rec.id }, data: { status: 'SUBMITTED', transactionHash: hash, submittedAt: new Date() } });
  }

  /** Moves a record to its truthful state by consulting the ledger. Safe to call repeatedly. */
  async reconcile(tx: BlockchainTransaction): Promise<BlockchainTransaction> {
    if (tx.status === 'AWAITING_SIGNATURE' && tx.expiresAt && tx.expiresAt < new Date()) {
      return this.finish(tx, 'EXPIRED', 'EXPIRED', 'The signing window expired before the transaction was signed.');
    }
    if (tx.status !== 'SUBMITTED' || !tx.transactionHash) return tx;
    const o = await this.stellar.outcome(tx.transactionHash);
    if (o.state === 'SUCCESS') return this.confirm(tx, o.ledger);
    if (o.state === 'FAILED') return this.finish(tx, 'FAILED', 'CHAIN_FAILED', 'The transaction was included but failed on-chain. No assets moved.');
    if (tx.submittedAt && Date.now() - tx.submittedAt.getTime() > SUBMITTED_GIVE_UP_MS) {
      return this.finish(tx, 'EXPIRED', 'NOT_INCLUDED', 'The transaction was not included in a ledger before it expired. No assets moved.');
    }
    return tx;
  }

  private async confirm(tx: BlockchainTransaction, ledger: number) {
    const done = await this.prisma.blockchainTransaction.updateMany({ where: { id: tx.id, status: 'SUBMITTED' }, data: { status: 'CONFIRMED', ledger, confirmedAt: new Date() } });
    if (done.count === 0) return (await this.prisma.blockchainTransaction.findUnique({ where: { id: tx.id } }))!;
    const subs = await this.prisma.subscription.findMany({ where: { transactionId: tx.id }, include: { offering: true } });
    for (const s of subs) {
      await this.prisma.subscription.update({ where: { id: s.id }, data: { status: 'CONFIRMED' } });
      const o = s.offering;
      if (o.offeringContractId && o.tokenContractId) {
        // On-chain state is authoritative; DB values below are projections of it.
        const remaining = BigInt(await this.stellar.read<bigint>(o.offeringContractId, 'remaining'));
        await this.prisma.equityOffering.update({ where: { id: o.id }, data: { availableShares: remaining, status: remaining === 0n ? 'FULLY_SUBSCRIBED' : o.status } });
        const bal = await this.stellar.balanceOf(o.tokenContractId, s.walletAddress);
        await this.prisma.holding.upsert({
          where: { walletAddress_tokenContractId: { walletAddress: s.walletAddress, tokenContractId: o.tokenContractId } },
          update: { balance: bal, lastVerifiedLedger: ledger }, create: { walletAddress: s.walletAddress, tokenContractId: o.tokenContractId, balance: bal, lastVerifiedLedger: ledger },
        });
      }
      await this.notifications.notify(s.investorId, { type: 'SUBSCRIPTION_CONFIRMED', title: 'Subscription confirmed', message: `${s.quantity} ${s.offering.ticker} issued to your wallet on Stellar Testnet.`, link: '/portfolio', metadata: { transactionId: tx.id } });
    }
    await this.confirmTrades(tx.id, ledger);
    return (await this.prisma.blockchainTransaction.findUnique({ where: { id: tx.id } }))!;
  }

  /** Ledger confirmed a settlement: only now does a trade become SETTLED, and ownership projections refresh from chain. */
  private async confirmTrades(txId: string, ledger: number) {
    const trades = await this.prisma.trade.findMany({ where: { settlementTransactionId: txId }, include: { offering: true, buyOrder: true, sellOrder: true } });
    for (const t of trades) {
      await this.prisma.$transaction((db) => markSettled(db, t.id));
      const token = t.offering.tokenContractId!;
      for (const w of [t.buyerWallet, t.sellerWallet]) {
        const bal = await this.stellar.balanceOf(token, w);
        await this.prisma.holding.upsert({ where: { walletAddress_tokenContractId: { walletAddress: w, tokenContractId: token } }, update: { balance: bal, lastVerifiedLedger: ledger }, create: { walletAddress: w, tokenContractId: token, balance: bal, lastVerifiedLedger: ledger } });
      }
      await this.notifications.notifyMany([t.buyOrder.investorId, t.sellOrder.investorId], { type: 'TRADE_SETTLED', title: 'Trade settled', message: `${t.quantity} ${t.offering.ticker} settled on Stellar Testnet. The tokens and DUSD have moved.`, link: `/markets/${t.offeringId}`, metadata: { tradeId: t.id } });
    }
  }

  private async finish(tx: BlockchainTransaction, status: 'FAILED' | 'EXPIRED', code: string, message: string) {
    const done = await this.prisma.blockchainTransaction.updateMany({
      where: { id: tx.id, status: { in: ['SUBMITTED', 'AWAITING_SIGNATURE', 'PREPARED'] } }, data: { status, errorCode: code, errorMessage: message },
    });
    if (done.count) {
      const trades = await this.prisma.trade.findMany({ where: { settlementTransactionId: tx.id }, include: { buyOrder: true, sellOrder: true } });
      for (const t of trades) {
        await this.prisma.$transaction((db) => rollbackTrade(db, t.id, message));
        await this.notifications.notifyMany([t.buyOrder.investorId, t.sellOrder.investorId], { type: 'TRADE_FAILED', title: 'Trade settlement did not complete', message: `${message} No assets moved and your order quantity is back on the book.`, link: `/markets/${t.offeringId}`, metadata: { tradeId: t.id } });
      }
      await this.prisma.subscription.updateMany({ where: { transactionId: tx.id, status: { in: ['PENDING_SIGNATURE', 'SUBMITTED', 'CREATED'] } }, data: { status: status === 'EXPIRED' ? 'EXPIRED' : 'FAILED' } });
      if (tx.userId) await this.notifications.notify(tx.userId, { type: `TX_${status}`, title: status === 'EXPIRED' ? 'Transaction expired' : 'Transaction failed', message, link: '/activity', metadata: { transactionId: tx.id } });
    }
    return (await this.prisma.blockchainTransaction.findUnique({ where: { id: tx.id } }))!;
  }
}
