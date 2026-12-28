import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser, Public, Roles } from '../common/decorators/index.js';
import { PrismaService } from '../database/prisma.service.js';
import { CreateOrderDto, SignatureDto } from './exchange.dto.js';
import { OrdersService, TRADABLE } from './orders.service.js';
import { SettlementService } from './settlement.service.js';
import { PriceReferenceService } from '../market/price-reference.service.js';
import { IsOptional, Matches } from 'class-validator';

class WalletQuery { @IsOptional() @Matches(/^[GC][A-Z2-7]{55}$/) wallet?: string }

@ApiTags('markets')
@Controller('markets')
export class MarketsController {
  constructor(private readonly prisma: PrismaService, private readonly orders: OrdersService, private readonly settlement: SettlementService, private readonly prices: PriceReferenceService) {}

  /** Market data is derived only from real settled trades and live resting orders. Nothing is invented. */
  @Public() @Get()
  async list() {
    const offs = await this.prisma.equityOffering.findMany({ where: { tokenContractId: { not: null }, status: { in: [...TRADABLE] } }, include: { company: true }, orderBy: { name: 'asc' } });
    const since = new Date(Date.now() - 24 * 3_600_000);
    return Promise.all(offs.map(async (o) => {
      const [last, vol, live] = await Promise.all([
        this.prisma.trade.findFirst({ where: { offeringId: o.id, status: 'SETTLED' }, orderBy: { updatedAt: 'desc' } }),
        this.prisma.trade.findMany({ where: { offeringId: o.id, status: 'SETTLED', updatedAt: { gte: since } }, select: { quantity: true, totalAmount: true } }),
        this.prisma.order.findMany({ where: { offeringId: o.id, status: { in: ['OPEN', 'PARTIALLY_FILLED'] }, remainingQuantity: { gt: 0n } }, select: { side: true, limitPrice: true, remainingQuantity: true, createdAt: true } }),
      ]);
      const buys = live.filter((x) => x.side === 'BUY'); const sells = live.filter((x) => x.side === 'SELL');
      const bestBid = buys.reduce<bigint | null>((m, x) => (m === null || x.limitPrice > m ? x.limitPrice : m), null);
      const bestAsk = sells.reduce<bigint | null>((m, x) => (m === null || x.limitPrice < m ? x.limitPrice : m), null);
      const sizeAt = (rows: typeof live, price: bigint | null) => (price === null ? null : rows.filter((x) => x.limitPrice === price).reduce((a, x) => a + x.remainingQuantity, 0n));
      const lastOrderAt = live.reduce<Date | null>((m, x) => (m === null || x.createdAt > m ? x.createdAt : m), null);
      return {
        offeringId: o.id, ticker: o.ticker, name: o.name, company: { name: o.company.name, slug: o.company.slug, sector: o.company.sector, assetClass: o.company.assetClass, logoUrl: o.company.logoUrl },
        offeringPrice: o.pricePerShare, lastTradePrice: last?.executionPrice ?? null, bestBid, bestAsk, bestBidQty: sizeAt(buys, bestBid), bestAskQty: sizeAt(sells, bestAsk), openBuyOrders: buys.length, openSellOrders: sells.length, lastOrderAt: lastOrderAt?.toISOString() ?? null,
        volume24hShares: vol.reduce((a, t) => a + t.quantity, 0n), volume24hValue: vol.reduce((a, t) => a + t.totalAmount, 0n), trades24h: vol.length,
        indicativePriceSource: last ? 'LAST_SETTLED_TRADE' : 'OFFERING_PRICE',
      };
    }));
  }

  /** Reference price and the allowed order band, so the form can warn before the server would refuse. */
  @Public() @Get(':id/reference')
  async reference(@Param('id', ParseUUIDPipe) id: string) {
    const off = await this.prisma.equityOffering.findUnique({ where: { id } });
    if (!off) throw new NotFoundException({ code: 'MARKET_NOT_FOUND', message: 'Market not found.' });
    const r = await this.prices.reference(off);
    return { reference: r.reference, source: r.source, bandBps: r.bandBps, low: r.low, high: r.high, asOf: r.asOf, oracle: r.oracle, note: r.note ?? null, enforced: this.prices.bandsEnabled };
  }

  @Public() @Get(':id/book')
  async book(@Param('id', ParseUUIDPipe) id: string) {
    const rows = await this.prisma.order.groupBy({ by: ['side', 'limitPrice'], where: { offeringId: id, status: { in: ['OPEN', 'PARTIALLY_FILLED'] } }, _sum: { remainingQuantity: true }, _count: true });
    const lvl = (side: 'BUY' | 'SELL') => rows.filter((r) => r.side === side).map((r) => ({ price: r.limitPrice, quantity: r._sum.remainingQuantity ?? 0n, orders: r._count }));
    return { bids: lvl('BUY').sort((a, b) => (a.price < b.price ? 1 : -1)), asks: lvl('SELL').sort((a, b) => (a.price > b.price ? 1 : -1)) };
  }

  /** Public tape: SETTLED trades only. Matched-but-unsettled executions are counted separately and labelled as such. */
  @Public() @Get(':id/trades')
  async trades(@Param('id', ParseUUIDPipe) id: string) {
    await this.settlement.syncPending({ offeringId: id });
    const [settled, awaiting] = await Promise.all([
      this.prisma.trade.findMany({ where: { offeringId: id, status: 'SETTLED' }, orderBy: { updatedAt: 'desc' }, take: 30, select: { id: true, quantity: true, executionPrice: true, totalAmount: true, updatedAt: true, settlementTransaction: { select: { transactionHash: true } } } }),
      this.prisma.trade.count({ where: { offeringId: id, status: { in: ['MATCHED', 'SETTLEMENT_PENDING'] } } }),
    ]);
    return { settled: settled.map((t) => ({ id: t.id, quantity: t.quantity, price: t.executionPrice, total: t.totalAmount, settledAt: t.updatedAt, transactionHash: t.settlementTransaction?.transactionHash ?? null })), awaitingSettlement: awaiting };
  }

  @ApiBearerAuth() @Roles('INVESTOR') @Get(':id/availability')
  availability(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Query() q: WalletQuery) {
    if (!q.wallet) throw new NotFoundException({ code: 'WALLET_REQUIRED', message: 'wallet query parameter is required.' });
    return this.orders.availability(u.id, q.wallet, id);
  }
}

@ApiTags('orders') @ApiBearerAuth()
@Controller()
export class OrdersController {
  constructor(private readonly prisma: PrismaService, private readonly orders: OrdersService, private readonly settlement: SettlementService) {}

  @Roles('INVESTOR') @Post('orders')
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateOrderDto) { return this.orders.create(u.id, dto); }

  @Roles('INVESTOR') @Get('orders')
  mine(@CurrentUser() u: AuthUser) {
    return this.prisma.order.findMany({ where: { investorId: u.id }, include: { offering: { select: { ticker: true, name: true } } }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Roles('INVESTOR') @Post('orders/:id/cancel')
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.orders.cancel(u.id, id); }

  @Roles('INVESTOR') @Get('trades')
  async myTrades(@CurrentUser() u: AuthUser) {
    await this.settlement.syncPending({ OR: [{ buyOrder: { investorId: u.id } }, { sellOrder: { investorId: u.id } }] });
    const trades = await this.prisma.trade.findMany({
      where: { OR: [{ buyOrder: { investorId: u.id } }, { sellOrder: { investorId: u.id } }] }, include: { offering: { select: { ticker: true } }, buyOrder: { select: { investorId: true } }, settlementTransaction: { select: { transactionHash: true, status: true } } },
      orderBy: { createdAt: 'desc' }, take: 100,
    });
    return trades.map(({ buyOrder, authEntries: _a, buyerSignature, sellerSignature, ...t }) => ({ ...t, role: buyOrder.investorId === u.id ? 'BUYER' : 'SELLER', signed: { buyer: !!buyerSignature, seller: !!sellerSignature } }));
  }

  @Roles('INVESTOR') @Post('trades/:id/settlement')
  prepare(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.settlement.prepare(u.id, id); }

  @Roles('INVESTOR') @Get('trades/:id/settlement')
  status(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.settlement.status(u.id, id); }

  @Roles('INVESTOR') @Post('trades/:id/signature')
  sign(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SignatureDto) { return this.settlement.sign(u.id, id, dto.signature); }
}
