'use client';
import { Card, CardTitle } from '@/components/ui/card';
import { DETAIL_CARD, DETAIL_TITLE } from '@/components/shared/detail';
import { dusd, shares, stellarExpert } from '@/features/market/format';
import { useBookQuery, useTapeQuery, type BookLevel } from './trading-api';

function Side({ title, rows, tone }: { title: string; rows: BookLevel[]; tone: 'bid' | 'ask' }) {
  return (
    <div className="min-w-0 flex-1">
      <h4 className="mb-1 text-label font-medium text-fg-muted">{title}</h4>
      {rows.length === 0 ? <p className="text-body-sm text-fg-tertiary">No {tone === 'bid' ? 'buy' : 'sell'} orders</p> : (
        <ul className="space-y-0.5">{rows.slice(0, 8).map((r) => (
          <li key={r.price} className="flex justify-between gap-2 text-body-sm"><span className={`num ${tone === 'bid' ? 'text-success' : 'text-danger-fg'}`}>{dusd(r.price)}</span><span className="num text-fg-secondary">{shares(r.quantity)}</span></li>
        ))}</ul>
      )}
    </div>
  );
}

export function OrderBook({ id }: { id: string }) {
  const { data } = useBookQuery(id, { pollingInterval: 5000, skipPollingIfUnfocused: true });
  return (
    <Card className={DETAIL_CARD}><CardTitle className={DETAIL_TITLE}>Order book</CardTitle>
      <div className="flex gap-6"><Side title="Bids (buy)" rows={data?.bids ?? []} tone="bid" /><Side title="Asks (sell)" rows={data?.asks ?? []} tone="ask" /></div>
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
