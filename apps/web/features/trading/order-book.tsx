'use client';
import { useMemo } from 'react';
import { formatUnits, PAYMENT_DECIMALS } from '@equora/shared';
import { useAppDispatch } from '@/store/hooks';
import { draftOrder } from '@/store/ui-slice';
import { cn } from '@/lib/utils';
import { Card, CardTitle } from '@/components/ui/card';
import { DETAIL_CARD, DETAIL_TITLE } from '@/components/shared/detail';
import { dusd, shares, stellarExpert } from '@/features/market/format';
import { useBookQuery, useMyOrdersQuery, useTapeQuery, type BookLevel } from './trading-api';

const DEPTH = 8;

/** One price level. Click to trade at that price; levels made up only of your own orders have nothing for you to trade against. */
function Level({ r, tone, mine, max }: { r: BookLevel; tone: 'bid' | 'ask'; mine: boolean; max: bigint }) {
  const dispatch = useAppDispatch();
  const pct = max > 0n ? Number((BigInt(r.quantity) * 100n) / max) : 0;
  const body = (
    <>
      <span aria-hidden className={cn('absolute inset-y-0 right-0 -z-0 rounded-sm', tone === 'bid' ? 'bg-success/15' : 'bg-danger/15')} style={{ width: `${Math.max(4, pct)}%` }} />
      <span className={cn('num relative', tone === 'bid' ? 'text-success' : 'text-danger-fg')}>{formatUnits(BigInt(r.price), PAYMENT_DECIMALS, 2)}</span>
      <span className="num relative text-fg-secondary">{shares(r.quantity)}</span>
      <span className="relative w-12 text-right text-label font-medium text-brand">{mine ? <span className="font-normal text-fg-muted">Yours</span> : tone === 'ask' ? 'Buy' : 'Sell'}</span>
    </>
  );
  const row = 'relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-sm px-2 py-1 text-body-sm';
  return (
    <li>{mine ? <div className={row}>{body}</div> : (
      <button type="button" title={tone === 'ask' ? 'Buy at this price' : 'Sell at this price'} className={cn(row, 'text-left transition-colors hover:bg-surface-raised')}
        onClick={() => dispatch(draftOrder({ side: tone === 'ask' ? 'BUY' : 'SELL', price: formatUnits(BigInt(r.price), PAYMENT_DECIMALS), qty: r.quantity }))}>{body}</button>
    )}</li>
  );
}

/** Trading-style ladder: asks above (best nearest the middle), the spread, then bids. */
export function OrderBook({ id }: { id: string }) {
  const { data } = useBookQuery(id, { pollingInterval: 5000, skipPollingIfUnfocused: true });
  const { data: orders } = useMyOrdersQuery(undefined, { pollingInterval: 6000, skipPollingIfUnfocused: true });
  const mine = useMemo(() => {
    const out = { BUY: new Map<string, number>(), SELL: new Map<string, number>() };
    for (const o of orders ?? []) {
      if (o.offeringId !== id || !['OPEN', 'PARTIALLY_FILLED'].includes(o.status)) continue;
      out[o.side].set(o.limitPrice, (out[o.side].get(o.limitPrice) ?? 0) + 1);
    }
    return out;
  }, [orders, id]);
  const asks = (data?.asks ?? []).slice(0, DEPTH); // best (lowest) first
  const bids = (data?.bids ?? []).slice(0, DEPTH); // best (highest) first
  const max = [...asks, ...bids].reduce((m, r) => (BigInt(r.quantity) > m ? BigInt(r.quantity) : m), 0n);
  const spread = asks[0] && bids[0] ? BigInt(asks[0].price) - BigInt(bids[0].price) : null;
  const head = 'flex justify-between px-2 text-micro uppercase tracking-wide text-fg-tertiary';
  return (
    <Card className="gap-3 rounded-card p-4"><CardTitle className="text-body font-medium">Order book</CardTitle>
      <div className={head}><span>Price (DUSD)</span><span>Size</span><span className="w-12" /></div>
      {asks.length === 0 ? <p className="px-2 py-3 text-body-sm text-fg-tertiary">No sell orders</p> : <ul className="space-y-0.5">{[...asks].reverse().map((r) => <Level key={r.price} r={r} tone="ask" max={max} mine={(mine.SELL.get(r.price) ?? 0) >= r.orders} />)}</ul>}
      <div className="flex items-center justify-between border-y border-border px-2 py-2 text-label text-fg-muted"><span>Spread</span><span className="num font-medium text-fg">{spread !== null ? formatUnits(spread, PAYMENT_DECIMALS, 2) : '—'}</span></div>
      {bids.length === 0 ? <p className="px-2 py-3 text-body-sm text-fg-tertiary">No buy orders</p> : <ul className="space-y-0.5">{bids.map((r) => <Level key={r.price} r={r} tone="bid" max={max} mine={(mine.BUY.get(r.price) ?? 0) >= r.orders} />)}</ul>}
    </Card>
  );
}

export function TradeTape({ id }: { id: string }) {
  const { data } = useTapeQuery(id, { pollingInterval: 8000, skipPollingIfUnfocused: true });
  return (
    <Card className={DETAIL_CARD}><CardTitle className={DETAIL_TITLE}>Recent settled trades</CardTitle>
      {data?.awaitingSettlement ? <p className="text-label text-warning">{data.awaitingSettlement} matched execution{data.awaitingSettlement > 1 ? 's' : ''} awaiting settlement — not yet trades.</p> : null}
      {!data?.settled.length ? <p className="text-body-sm text-fg-tertiary">No settled trades yet.</p> : (
        <ul className="space-y-1">{data.settled.slice(0, 10).map((t) => (
          <li key={t.id} className="flex justify-between gap-2 text-body-sm"><span className="num">{shares(t.quantity)} @ {dusd(t.price)}</span>
            {t.transactionHash ? <a className="num text-brand hover:underline" href={stellarExpert(t.transactionHash)} target="_blank" rel="noreferrer">{new Date(t.settledAt).toLocaleTimeString()}</a> : null}</li>
        ))}</ul>
      )}
    </Card>
  );
}
