import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StellarService, type SettleParams } from '../stellar/stellar.service.js';
import { EligibilityService } from '../market/eligibility.service.js';
import { OrdersService } from './orders.service.js';
import { TransactionsService } from '../transactions/transactions.service.js';
import type { Trade } from '../generated/prisma/client.js';

const SIGN_WINDOW_MS = 12 * 60_000;

/**
 * Two-party settlement. A match is NOT a trade until the ledger says so:
 *   MATCHED → (prepare) SETTLEMENT_PENDING [AWAITING_SIGNATURE] → both sign auth entries → SUBMITTED → SETTLED | FAILED
 * Each party signs ONLY their own authorisation entry in their wallet; the platform key pays fees and cannot alter the call.
 */
@Injectable()
export class SettlementService {
  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly elig: EligibilityService, private readonly orders: OrdersService, private readonly txs: TransactionsService, private readonly notifications: NotificationsService) {}

  /** Verifies any in-flight settlement against the ledger so reads never show a stale state. */
  async syncPending(where: object = {}) {
    const pending = await this.prisma.trade.findMany({ where: { ...where, status: 'SETTLEMENT_PENDING', settlementTransaction: { status: { in: ['SUBMITTED', 'AWAITING_SIGNATURE'] } } }, include: { settlementTransaction: true } });
    for (const t of pending) if (t.settlementTransaction) await this.txs.reconcile(t.settlementTransaction).catch(() => undefined);
  }

  private async load(userId: string, id: string) {
    const t = await this.prisma.trade.findUnique({ where: { id }, include: { offering: true, buyOrder: true, sellOrder: true } });
    if (!t) throw new NotFoundException({ code: 'TRADE_NOT_FOUND', message: 'Trade not found.' });
    const role = t.buyOrder.investorId === userId ? 'BUYER' : t.sellOrder.investorId === userId ? 'SELLER' : null;
    if (!role) throw new NotFoundException({ code: 'TRADE_NOT_FOUND', message: 'Trade not found.' });
    return { t, role: role as 'BUYER' | 'SELLER' };
  }

  private params(t: Trade, token: string): SettleParams {
    return { tradeId: t.id, buyer: t.buyerWallet, seller: t.sellerWallet, equityToken: token, paymentToken: this.stellar.paymentAssetId!, quantity: t.quantity, price: t.executionPrice };
  }

  private view(t: Trade & { settlementTransactionId: string | null }, role: 'BUYER' | 'SELLER') {
    const entries = (t.authEntries as string[] | null) ?? [];
    const myAddr = role === 'BUYER' ? t.buyerWallet : t.sellerWallet;
    const mine = entries.find((e) => this.stellar.entryAddress(e) === myAddr);
    const signed = { buyer: !!t.buyerSignature, seller: !!t.sellerSignature };
    return {
      tradeId: t.id, status: t.status, role, transactionId: t.settlementTransactionId, signed, failureReason: t.failureReason,
      signingRequest: mine && t.status === 'SETTLEMENT_PENDING' && !(role === 'BUYER' ? signed.buyer : signed.seller) && t.validUntilLedger
        ? (this.stellar.isContractAccount(myAddr)
          ? { kind: 'passkey' as const, address: myAddr, entryXdr: mine, validUntil: t.validUntilLedger, networkPassphrase: this.stellar.passphrase }
          : { kind: 'ed25519' as const, address: myAddr, preimageXdr: this.stellar.authPreimageXdr(mine, t.validUntilLedger), networkPassphrase: this.stellar.passphrase })
        : null,
    };
  }

  /** Either party starts settlement. Idempotent: calling again returns the pending request. */
  async prepare(userId: string, id: string) {
    const { t, role } = await this.load(userId, id);
    if (t.status === 'SETTLEMENT_PENDING') return this.view(t, role);
    if (t.status !== 'MATCHED') throw new ConflictException({ code: 'INVALID_STATE', message: `A ${t.status.toLowerCase()} trade cannot be settled.` });
    const token = t.offering.tokenContractId!;
    const [buyerFunds, sellerShares] = await Promise.all([this.stellar.balanceOf(this.stellar.paymentAssetId!, t.buyerWallet), this.stellar.balanceOf(token, t.sellerWallet)]);
    if (buyerFunds < t.totalAmount) {
      await this.prisma.$transaction((db) => this.orders.rollbackTrade(db, t.id, 'Buyer no longer holds enough DUSD.', [t.buyOrderId]));
      await this.notifications.notifyTradeParties(t.id, { type: 'TRADE_FAILED', title: 'Trade settlement did not complete', message: 'The settlement was cancelled and no assets moved. Your order is back on the book if it is still valid.', link: '/markets' });
      throw new BadRequestException({ code: 'BUYER_UNDERFUNDED', message: 'The buyer no longer holds enough DUSD. The trade was cancelled and the buy order withdrawn.' });
    }
    if (sellerShares < t.quantity) {
      await this.prisma.$transaction((db) => this.orders.rollbackTrade(db, t.id, 'Seller no longer holds enough shares.', [t.sellOrderId]));
      await this.notifications.notifyTradeParties(t.id, { type: 'TRADE_FAILED', title: 'Trade settlement did not complete', message: 'The settlement was cancelled and no assets moved. Your order is back on the book if it is still valid.', link: '/markets' });
      throw new BadRequestException({ code: 'SELLER_SHORT', message: 'The seller no longer holds enough shares. The trade was cancelled and the sell order withdrawn.' });
    }
    // The on-chain allowlist must include both parties (it is what the token contract enforces).
    for (const [uid, w] of [[t.buyOrder.investorId, t.buyerWallet], [t.sellOrder.investorId, t.sellerWallet]] as const) {
      const e = await this.prisma.investorEligibility.findUnique({ where: { walletAddress: w } });
      if (e?.eligibilityStatus !== 'APPROVED') {
        await this.prisma.$transaction((db) => this.orders.rollbackTrade(db, t.id, 'A party is no longer eligible.', [uid === t.buyOrder.investorId ? t.buyOrderId : t.sellOrderId]));
      await this.notifications.notifyTradeParties(t.id, { type: 'TRADE_FAILED', title: 'Trade settlement did not complete', message: 'The settlement was cancelled and no assets moved. Your order is back on the book if it is still valid.', link: '/markets' });
        throw new ForbiddenException({ code: 'PARTY_NOT_ELIGIBLE', message: 'A counterparty is no longer eligible. The trade was cancelled.' });
      }
      await this.elig.syncToken(uid, w, token, true);
    }
    let prep;
    try { prep = await this.stellar.prepareSettlement(this.params(t, token)); }
    catch (e) {
      await this.prisma.$transaction((db) => this.orders.rollbackTrade(db, t.id, 'Settlement simulation was rejected by the contract.'));
      await this.notifications.notifyTradeParties(t.id, { type: 'TRADE_FAILED', title: 'Trade settlement did not complete', message: 'The settlement was cancelled and no assets moved. Your order is back on the book if it is still valid.', link: '/markets' });
      throw e;
    }
    const updated = await this.prisma.$transaction(async (db) => {
      const fresh = await db.trade.findUniqueOrThrow({ where: { id: t.id } });
      if (fresh.status !== 'MATCHED') throw new ConflictException({ code: 'INVALID_STATE', message: 'The trade changed state; refresh and retry.' });
      const tx = await db.blockchainTransaction.create({
        data: { userId: null, contractId: this.stellar.exchangeId, transactionType: 'TRADE_SETTLEMENT', status: 'AWAITING_SIGNATURE', idempotencyKey: `settle:${t.id}`, expiresAt: new Date(Date.now() + SIGN_WINDOW_MS) },
      });
      return db.trade.update({ where: { id: t.id }, data: { status: 'SETTLEMENT_PENDING', settlementTransactionId: tx.id, authEntries: prep.entries, validUntilLedger: prep.validUntil } });
    });
    return this.view(updated, role);
  }

  /** Records one party's wallet signature after verifying it; when both are present, assembles and submits. */
  async sign(userId: string, id: string, signature: string) {
    const { t, role } = await this.load(userId, id);
    if (t.status !== 'SETTLEMENT_PENDING' || !t.validUntilLedger) throw new ConflictException({ code: 'INVALID_STATE', message: 'This trade is not awaiting signatures.' });
    const entries = t.authEntries as string[];
    const addr = role === 'BUYER' ? t.buyerWallet : t.sellerWallet;
    const entry = entries.find((e) => this.stellar.entryAddress(e) === addr)!;
    const valid = this.stellar.isContractAccount(addr) ? this.stellar.verifyPasskeyEntry(entry, signature, addr) : this.stellar.verifyAuthSignature(entry, t.validUntilLedger, addr, signature);
    if (!valid) throw new BadRequestException({ code: 'INVALID_SIGNATURE', message: 'The signature does not match your wallet and this exact trade.' });
    const field = role === 'BUYER' ? 'buyerSignature' : 'sellerSignature';
    // Conditional update: a signature is recorded once, and only while the trade still awaits signatures.
    const claimed = await this.prisma.trade.updateMany({ where: { id, status: 'SETTLEMENT_PENDING', [field]: null }, data: { [field]: signature } });
    if (claimed.count === 0 && !(t[field])) throw new ConflictException({ code: 'INVALID_STATE', message: 'This trade is no longer awaiting your signature.' });
    const fresh = await this.prisma.trade.findUniqueOrThrow({ where: { id } });
    if (!(fresh.buyerSignature && fresh.sellerSignature)) {
      await this.notifications.notifyTradeParties(id, { type: 'TRADE_YOUR_TURN', title: 'Your turn to sign', message: 'The other party has signed. Sign your side to settle the trade.', link: `/markets/${t.offeringId}`, metadata: { tradeId: id } }, role === 'BUYER' ? 'SELLER' : 'BUYER');
    }
    if (fresh.buyerSignature && fresh.sellerSignature) await this.submit(fresh.id);
    return this.view(await this.prisma.trade.findUniqueOrThrow({ where: { id } }), role);
  }

  /** Exactly one caller wins the right to submit (SETTLEMENT_PENDING tx → SUBMITTED), so settlement cannot be duplicated. */
  private async submit(id: string) {
    const t = await this.prisma.trade.findUniqueOrThrow({ where: { id }, include: { offering: true } });
    const claim = await this.prisma.blockchainTransaction.updateMany({ where: { id: t.settlementTransactionId!, status: 'AWAITING_SIGNATURE', transactionHash: null }, data: { status: 'PREPARED' } });
    if (claim.count === 0) return;
    try {
      const hash = await this.stellar.finalizeSettlement(this.params(t, t.offering.tokenContractId!), t.authEntries as string[], t.validUntilLedger!, {
        [t.buyerWallet]: t.buyerSignature!, [t.sellerWallet]: t.sellerSignature!,
      });
      await this.prisma.blockchainTransaction.update({ where: { id: t.settlementTransactionId! }, data: { status: 'SUBMITTED', transactionHash: hash, submittedAt: new Date() } });
    } catch (e) {
      await this.prisma.blockchainTransaction.update({ where: { id: t.settlementTransactionId! }, data: { status: 'FAILED', errorCode: 'SUBMIT_FAILED', errorMessage: 'The settlement could not be submitted. No assets moved.' } });
      await this.prisma.$transaction((db) => this.orders.rollbackTrade(db, id, 'Settlement could not be submitted.'));
      await this.notifications.notifyTradeParties(id, { type: 'TRADE_FAILED', title: 'Trade settlement did not complete', message: 'The settlement was cancelled and no assets moved. Your order is back on the book if it is still valid.', link: '/markets' });
      throw e;
    }
  }

  async status(userId: string, id: string) {
    await this.syncPending({ id });
    const { t, role } = await this.load(userId, id);
    return this.view(t, role);
  }
}
