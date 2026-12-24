import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { parseUnits, PAYMENT_DECIMALS } from '@equora/shared';
import { PrismaService } from '../database/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { PriceReferenceService } from '../market/price-reference.service.js';
import { withinBand } from '../market/price-band.js';
import { AuditService } from '../audit/audit.service.js';
import type { Order, Prisma, Trade } from '../generated/prisma/client.js';
import type { CreateOrderDto } from './exchange.dto.js';

type Db = Prisma.TransactionClient;
const fail = (code: string, message: string) => new BadRequestException({ code, message });
const ACTIVE = ['OPEN', 'PARTIALLY_FILLED'] as const;
const UNSETTLED = ['MATCHED', 'SETTLEMENT_PENDING'] as const;
export const TRADABLE = ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED'] as const;

import { applyFill, deriveOrderStatus, lockKey, rollbackTrade } from './trade-lifecycle.js';
export { deriveOrderStatus };

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly audit: AuditService, private readonly notifications: NotificationsService, private readonly prices: PriceReferenceService) {}

  /** Serialises book mutations per market, then per wallet (always in that order → no deadlocks). */
  private async lock(db: Db, ...keys: string[]) {
    for (const k of keys) await lockKey(db, k);
  }

  /** DUSD / shares already promised by open orders and by matched-but-unsettled trades. The chain is still the final arbiter. */
  private async reserved(db: Db, wallet: string, offeringId: string) {
    const [buys, sells, tBuy, tSell] = await Promise.all([
      db.order.findMany({ where: { walletAddress: wallet, side: 'BUY', status: { in: [...ACTIVE] } }, select: { remainingQuantity: true, limitPrice: true } }),
      db.order.findMany({ where: { walletAddress: wallet, side: 'SELL', offeringId, status: { in: [...ACTIVE] } }, select: { remainingQuantity: true } }),
      db.trade.findMany({ where: { buyerWallet: wallet, status: { in: [...UNSETTLED] } }, select: { totalAmount: true } }),
      db.trade.findMany({ where: { sellerWallet: wallet, offeringId, status: { in: [...UNSETTLED] } }, select: { quantity: true } }),
    ]);
    const funds = buys.reduce((a, o) => a + o.remainingQuantity * o.limitPrice, 0n) + tBuy.reduce((a, t) => a + t.totalAmount, 0n);
    const stock = sells.reduce((a, o) => a + o.remainingQuantity, 0n) + tSell.reduce((a, t) => a + t.quantity, 0n);
    return { funds, stock };
  }

  async availability(userId: string, wallet: string, offeringId: string) {
    const o = await this.prisma.equityOffering.findUnique({ where: { id: offeringId } });
    if (!o?.tokenContractId) throw new NotFoundException({ code: 'MARKET_NOT_FOUND', message: 'Market not found.' });
    const [dusd, equity] = await Promise.all([this.stellar.balanceOf(this.stellar.paymentAssetId!, wallet), this.stellar.balanceOf(o.tokenContractId, wallet)]);
    const r = await this.reserved(this.prisma, wallet, offeringId);
    const pos = (v: bigint) => (v > 0n ? v : 0n);
    return { dusdBalance: dusd, dusdAvailable: pos(dusd - r.funds), sharesBalance: equity, sharesAvailable: pos(equity - r.stock) };
  }

  async create(userId: string, dto: CreateOrderDto) {
    const dup = await this.prisma.order.findUnique({ where: { investorId_idempotencyKey: { investorId: userId, idempotencyKey: dto.idempotencyKey } } });
    if (dup) return { order: dup, trades: await this.prisma.trade.findMany({ where: { OR: [{ buyOrderId: dup.id }, { sellOrderId: dup.id }] } }), duplicate: true };

    const off = await this.prisma.equityOffering.findUnique({ where: { id: dto.offeringId } });
    if (!off?.tokenContractId || !(TRADABLE as readonly string[]).includes(off.status)) throw new NotFoundException({ code: 'MARKET_NOT_OPEN', message: 'This market is not open for trading.' });
    const wallet = await this.prisma.wallet.findFirst({ where: { userId, publicKey: dto.walletAddress, isVerified: true } });
    if (!wallet) throw new ForbiddenException({ code: 'WALLET_NOT_VERIFIED', message: 'Connect and verify this wallet before trading.' });
    await this.stellar.assertAccountFunded(dto.walletAddress);
    const elig = await this.prisma.investorEligibility.findUnique({ where: { walletAddress: dto.walletAddress } });
    if (!elig || elig.userId !== userId || elig.eligibilityStatus !== 'APPROVED') throw new ForbiddenException({ code: 'NOT_ELIGIBLE', message: 'This wallet is not approved as an eligible demo investor.' });

    const qty = BigInt(dto.quantity);
    const price = parseUnits(dto.limitPrice, PAYMENT_DECIMALS);
    if (price <= 0n) throw fail('INVALID_PRICE', 'Price must be greater than zero.');
    if (this.prices.bandsEnabled) {
      const ref = await this.prices.reference(off);
      if (!withinBand(price, ref)) {
        const f = (v: bigint) => (Number(v) / 10 ** PAYMENT_DECIMALS).toFixed(2);
        throw fail('PRICE_OUT_OF_BAND', `Your price is outside the allowed range of ${f(ref.low)} to ${f(ref.high)} DUSD (${ref.bandBps / 100}% around the ${ref.source === 'ORACLE' ? `live ${ref.oracle?.symbol} price` : ref.source === 'LAST_TRADE' ? 'last trade' : 'offering price'} of ${f(ref.reference)}). Check the price for a typo.`);
      }
    }
    const [dusd, equity] = await Promise.all([this.stellar.balanceOf(this.stellar.paymentAssetId!, dto.walletAddress), this.stellar.balanceOf(off.tokenContractId, dto.walletAddress)]);

    const result = await this.prisma.$transaction(async (db) => {
      await this.lock(db, `market:${off.id}`, `wallet:${dto.walletAddress}`);
      const r = await this.reserved(db, dto.walletAddress, off.id);
      if (dto.side === 'BUY' && dusd - r.funds < qty * price) throw fail('INSUFFICIENT_FUNDS', 'Not enough available DUSD (open orders and unsettled trades already reserve part of your balance).');
      if (dto.side === 'SELL' && equity - r.stock < qty) throw fail('INSUFFICIENT_SHARES', 'Not enough available shares (open orders and unsettled trades already reserve part of your holding).');
      // Self-trades are never matched, so an order that crosses your own resting order would sit above it and leave a crossed book.
      const own = await db.order.count({
        where: {
          offeringId: off.id, investorId: userId, side: dto.side === 'BUY' ? 'SELL' : 'BUY', status: { in: [...ACTIVE] }, remainingQuantity: { gt: 0n },
          limitPrice: dto.side === 'BUY' ? { lte: price } : { gte: price },
        },
      });
      if (own > 0) throw fail('SELF_TRADE', 'This would trade against your own open order. Cancel it first or choose a different price.');
      let order = await db.order.create({
        data: {
          investorId: userId, walletAddress: dto.walletAddress, offeringId: off.id, side: dto.side, quantity: qty, remainingQuantity: qty, limitPrice: price,
          reservedAmount: dto.side === 'BUY' ? qty * price : 0n, idempotencyKey: dto.idempotencyKey,
        },
      });
      const trades = await this.match(db, order);
      order = (await db.order.findUnique({ where: { id: order.id } }))!;
      return { order, trades };
    });
    await this.audit.record({ actorId: userId, action: 'order.create', entityType: 'order', entityId: result.order.id, metadata: { side: dto.side, quantity: dto.quantity, price: dto.limitPrice, trades: result.trades.length } });
    for (const t of result.trades) {
      await this.notifications.notifyTradeParties(t.id, { type: 'TRADE_MATCHED', title: 'Matched: sign to complete', message: `${t.quantity} ${off.ticker} matched. It is not a trade until both of you sign the settlement. Open the market and press Start settlement & sign.`, link: `/markets/${off.id}`, metadata: { tradeId: t.id } });
    }
    return { ...result, duplicate: false };
  }

  /** Price-time priority. Executes at the resting order's price. Caller holds the market lock. */
  private async match(db: Db, incoming: Order): Promise<Trade[]> {
    const buying = incoming.side === 'BUY';
    const book = await db.order.findMany({
      where: {
        offeringId: incoming.offeringId, side: buying ? 'SELL' : 'BUY', status: { in: [...ACTIVE] }, remainingQuantity: { gt: 0n },
        investorId: { not: incoming.investorId }, // no self-trades
        limitPrice: buying ? { lte: incoming.limitPrice } : { gte: incoming.limitPrice },
      },
      orderBy: [{ limitPrice: buying ? 'asc' : 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
    const trades: Trade[] = [];
    let remaining = incoming.remainingQuantity;
    for (const maker of book) {
      if (remaining === 0n) break;
      const fill = remaining < maker.remainingQuantity ? remaining : maker.remainingQuantity;
      const price = maker.limitPrice;
      const [buy, sell] = buying ? [incoming, maker] : [maker, incoming];
      const t = await db.trade.create({
        data: {
          offeringId: incoming.offeringId, buyOrderId: buy.id, sellOrderId: sell.id, buyerWallet: buy.walletAddress, sellerWallet: sell.walletAddress,
          quantity: fill, executionPrice: price, totalAmount: fill * price, status: 'MATCHED',
        },
      });
      trades.push(t);
      remaining -= fill;
      const makerRemaining = maker.remainingQuantity - fill;
      await applyFill(db, maker.id, makerRemaining);
    }
    await applyFill(db, incoming.id, remaining);
    return trades;
  }

  async cancel(userId: string, id: string) {
    const o = await this.prisma.order.findFirst({ where: { id, investorId: userId } });
    if (!o) throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Order not found.' });
    return this.prisma.$transaction(async (db) => {
      await this.lock(db, `market:${o.offeringId}`);
      const cur = await db.order.findUniqueOrThrow({ where: { id } });
      if (!(ACTIVE as readonly string[]).includes(cur.status)) throw fail('NOT_CANCELLABLE', `A ${cur.status.toLowerCase().replaceAll('_', ' ')} order cannot be cancelled. Matched quantity is already committed to settlement.`);
      const r = await db.order.update({ where: { id }, data: { status: 'CANCELLED', reservedAmount: 0n } });
      await this.audit.record({ actorId: userId, action: 'order.cancel', entityType: 'order', entityId: id }, db);
      return r;
    });
  }

  rollbackTrade = rollbackTrade;
}
