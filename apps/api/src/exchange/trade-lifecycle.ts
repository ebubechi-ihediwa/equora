import type { Order, Prisma } from '../generated/prisma/client.js';

type Db = Prisma.TransactionClient;
const UNSETTLED = ['MATCHED', 'SETTLEMENT_PENDING'];

/** Order lifecycle derived from remaining quantity and the settlement state of that order's trades. */
export function deriveOrderStatus(o: { quantity: bigint; remainingQuantity: bigint }, trades: { status: string }[]): Order['status'] {
  if (o.remainingQuantity > 0n) return o.remainingQuantity === o.quantity ? 'OPEN' : 'PARTIALLY_FILLED';
  return trades.some((t) => UNSETTLED.includes(t.status)) ? 'SETTLEMENT_PENDING' : 'FILLED';
}

export const lockKey = (db: Db, k: string) => db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${k}))`;

/** Writes remaining quantity, reservation and the derived status for one order. */
export async function applyFill(db: Db, orderId: string, remaining: bigint) {
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  const trades = await db.trade.findMany({ where: { OR: [{ buyOrderId: orderId }, { sellOrderId: orderId }] }, select: { status: true } });
  await db.order.update({
    where: { id: orderId },
    data: { remainingQuantity: remaining, reservedAmount: o.side === 'BUY' ? remaining * o.limitPrice : 0n, status: o.status === 'CANCELLED' ? 'CANCELLED' : deriveOrderStatus({ ...o, remainingQuantity: remaining }, trades) },
  });
}

/** Undo a failed/expired settlement: re-open the quantity on orders that are still live; reservations follow. */
export async function rollbackTrade(db: Db, tradeId: string, reason: string, cancelOrderIds: string[] = []) {
  const t = await db.trade.findUniqueOrThrow({ where: { id: tradeId } });
  if (t.status === 'FAILED' || t.status === 'SETTLED') return;
  await lockKey(db, `market:${t.offeringId}`);
  await db.trade.update({ where: { id: tradeId }, data: { status: 'FAILED', failureReason: reason } });
  for (const oid of [t.buyOrderId, t.sellOrderId]) {
    const o = await db.order.findUniqueOrThrow({ where: { id: oid } });
    if (o.status === 'CANCELLED') continue;
    if (cancelOrderIds.includes(oid)) { await db.order.update({ where: { id: oid }, data: { status: 'CANCELLED', reservedAmount: 0n } }); continue; }
    await applyFill(db, oid, o.remainingQuantity + t.quantity);
  }
}

/** Marks a trade settled after the ledger confirmed it, and settles the derived order statuses. */
export async function markSettled(db: Db, tradeId: string) {
  const t = await db.trade.update({ where: { id: tradeId }, data: { status: 'SETTLED' } });
  for (const oid of [t.buyOrderId, t.sellOrderId]) {
    const o = await db.order.findUniqueOrThrow({ where: { id: oid } });
    await applyFill(db, oid, o.remainingQuantity);
  }
  return t;
}
