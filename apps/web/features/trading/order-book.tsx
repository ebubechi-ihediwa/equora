'use client';
import { useMemo } from 'react';
import { formatUnits, PAYMENT_DECIMALS } from '@equora/shared';
import { useAppDispatch } from '@/store/hooks';
import { draftOrder } from '@/store/ui-slice';
import { Card, CardTitle } from '@/components/ui/card';
import { DETAIL_CARD, DETAIL_TITLE } from '@/components/shared/detail';
import { dusd, shares, stellarExpert } from '@/features/market/format';
import { useBookQuery, useMyOrdersQuery, useTapeQuery, type BookLevel } from './trading-api';

/** Price levels made up entirely of your own open orders: there is nothing there for you to trade against. */
function Side({ title, rows, tone, mine }: { title: string; rows: BookLevel[]; tone: 'bid' | 'ask'; mine: Map<string, number> }) {
  const dispatch = useAppDispatch();
  return (
    <div className="min-w-0 flex-1">
      <h4 className="mb-1 text-label font-medium text-fg-muted">{title}</h4>
      {rows.length === 0 ? <p className="text-body-sm text-fg-tertiary">No {tone === 'bid' ? 'buy' : 'sell'} orders</p> : (
        <ul className="space-y-0.5">{rows.slice(0, 8).map((r) => (
          <li key={r.price}>{(mine.get(r.price) ?? 0) >= r.orders ? (<div className="flex w-full items-center justify-between gap-2 px-1 text-body-sm"><span className={`num ${tone === 'bid' ? 'text-success' : 'text-danger-fg'}`}>{dusd(r.price)}</span><span className="num text-fg-secondary">{shares(r.quantity)}</span><span className="text-label text-fg-muted">Your order</span></div>) : (<button type="button" onClick={() => dispatch(draftOrder({ side: tone === 'ask' ? 'BUY' : 'SELL', price: formatUnits(BigInt(r.price), PAYMENT_DECIMALS), qty: r.quantity }))} title={tone === 'ask' ? 'Buy at this price' : 'Sell at this price'} className="flex w-full items-center justify-between gap-2 rounded px-1 text-left text-body-sm transition-colors hover:bg-surface-raised"><span className={`num ${tone === 'bid' ? 'text-success' : 'text-danger-fg'}`}>{dusd(r.price)}</span><span className="num text-fg-secondary">{shares(r.quantity)}</span><span className="text-label font-medium text-brand">{tone === 'ask' ? 'Buy' : 'Sell'}</span></button>)}</li>
        ))}</ul>
      )}
    </div>
  );
}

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
  return (
    <Card className={DETAIL_CARD}><CardTitle className={DETAIL_TITLE}>Order book</CardTitle>
      <div className="flex gap-6"><Side title="Bids (buy)" rows={data?.bids ?? []} tone="bid" mine={mine.BUY} /><Side title="Asks (sell)" rows={data?.asks ?? []} tone="ask" mine={mine.SELL} /></div>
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
