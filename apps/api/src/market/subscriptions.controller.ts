import { BadRequestException, Body, Controller, ForbiddenException, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { totalCost, type AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { EligibilityService } from './eligibility.service.js';
import { SubscribeDto } from './market.dto.js';

const SIGN_WINDOW_MS = 5 * 60_000;
const fail = (code: string, message: string) => new BadRequestException({ code, message });

@ApiTags('subscriptions') @ApiBearerAuth()
@Controller('offerings')
export class SubscriptionsController {
  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly elig: EligibilityService) {}

  /**
   * Prepares an unsigned subscription transaction. Nothing is issued here: the investor's wallet must sign and the
   * ledger must confirm. Every precondition is re-checked against chain state, not just the database.
   */
  @Roles('INVESTOR') @Post(':id/subscriptions')
  async subscribe(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SubscribeDto) {
    const existing = await this.prisma.subscription.findUnique({ where: { investorId_idempotencyKey: { investorId: user.id, idempotencyKey: dto.idempotencyKey } }, include: { transaction: true } });
    if (existing) return this.view(existing, existing.transaction);

    const o = await this.prisma.equityOffering.findUnique({ where: { id }, include: { company: true } });
    if (!o || o.status !== 'OPEN' || !o.offeringContractId || !o.tokenContractId) throw new NotFoundException({ code: 'OFFERING_NOT_OPEN', message: 'This offering is not open for subscription.' });
    const now = new Date();
    if (now < o.startDate || now > o.endDate) throw fail('OUTSIDE_WINDOW', 'This offering is outside its subscription window.');
    const wallet = await this.prisma.wallet.findFirst({ where: { userId: user.id, publicKey: dto.walletAddress, isVerified: true } });
    if (!wallet) throw new ForbiddenException({ code: 'WALLET_NOT_VERIFIED', message: 'Connect and verify this wallet before subscribing.' });
    await this.stellar.assertAccountFunded(dto.walletAddress);
    const e = await this.prisma.investorEligibility.findUnique({ where: { walletAddress: dto.walletAddress } });
    if (!e || e.userId !== user.id || e.eligibilityStatus !== 'APPROVED') throw new ForbiddenException({ code: 'NOT_ELIGIBLE', message: 'This wallet is not approved as an eligible demo investor yet.' });

    const shares = BigInt(dto.shares);
    if (o.minimumSubscription && shares < o.minimumSubscription) throw fail('BELOW_MINIMUM', `Minimum subscription is ${o.minimumSubscription} shares.`);
    const chainRemaining = BigInt(await this.stellar.read<bigint>(o.offeringContractId, 'remaining'));
    if (shares > chainRemaining) throw fail('EXCEEDS_AVAILABLE', `Only ${chainRemaining} shares remain.`);
    const prior = BigInt(await this.stellar.read<bigint>(o.offeringContractId, 'bought', [this.stellar.addr(dto.walletAddress)]));
    if (o.maximumSubscription && prior + shares > o.maximumSubscription) throw fail('ABOVE_MAXIMUM', `Maximum per investor is ${o.maximumSubscription} shares (you hold ${prior} from this offering).`);
    const cost = totalCost(shares, o.pricePerShare);
    const dusd = await this.stellar.balanceOf(this.stellar.paymentAssetId!, dto.walletAddress);
    if (dusd < cost) throw fail('INSUFFICIENT_FUNDS', 'Your wallet does not hold enough DUSD (demo dollars). Use the demo faucet first.');

    // Make the on-chain allowlist match the approved decision before the investor signs.
    await this.elig.syncToken(user.id, dto.walletAddress, o.tokenContractId, true);

    const subArgs = [this.stellar.addr(dto.walletAddress), this.stellar.i128(shares)];
    // A passkey smart wallet has no classic account to be the transaction source: the platform sources and pays, the wallet signs its authorisation.
    const prepared = this.stellar.isContractAccount(dto.walletAddress)
      ? await this.stellar.preparePartyAuth(o.offeringContractId, 'subscribe', subArgs, [dto.walletAddress]).then((p) => ({ xdr: JSON.stringify({ passkey: true, entry: p.entries[0], validUntil: p.validUntil }) }))
      : await this.stellar.prepareForUser(dto.walletAddress, o.offeringContractId, 'subscribe', subArgs);
    const sub = await this.prisma.$transaction(async (db) => {
      const tx = await db.blockchainTransaction.create({
        data: {
          userId: user.id, walletAddress: dto.walletAddress, contractId: o.offeringContractId, transactionType: 'SUBSCRIPTION', status: 'AWAITING_SIGNATURE',
          preparedXdr: prepared.xdr, idempotencyKey: dto.idempotencyKey, expiresAt: new Date(Date.now() + SIGN_WINDOW_MS),
        },
      });
      const s = await db.subscription.create({
        data: { offeringId: o.id, investorId: user.id, walletAddress: dto.walletAddress, quantity: shares, unitPrice: o.pricePerShare, totalAmount: cost, status: 'PENDING_SIGNATURE', transactionId: tx.id, idempotencyKey: dto.idempotencyKey },
      });
      return { s, tx };
    });
    return this.view(sub.s, sub.tx);
  }

  private view(s: { id: string; quantity: bigint; unitPrice: bigint; totalAmount: bigint; status: string }, tx: { id: string; status: string; preparedXdr: string | null; expiresAt: Date | null } | null) {
    return {
      subscriptionId: s.id, quantity: s.quantity, unitPrice: s.unitPrice, totalAmount: s.totalAmount, status: s.status,
      transaction: tx && {
        id: tx.id, status: tx.status, expiresAt: tx.expiresAt, networkPassphrase: this.stellar.passphrase,
        ...(tx.preparedXdr?.startsWith('{')
          ? { xdr: null, passkey: tx.status === 'AWAITING_SIGNATURE' ? { entryXdr: (JSON.parse(tx.preparedXdr) as { entry: string }).entry, validUntil: (JSON.parse(tx.preparedXdr) as { validUntil: number }).validUntil } : null }
          : { xdr: tx.status === 'AWAITING_SIGNATURE' ? tx.preparedXdr : null }),
      },
    };
  }
}
