'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { StatusPill } from '@/components/shared/listing';
import { AssetRow, LogoTile, Panel } from '@/components/shared/asset';
import { formatDisplay, PAYMENT_DECIMALS } from '@equora/shared';
import { cn } from '@/lib/utils';
import type { MarketDto } from './trading-api';

const plain = (v: string | null) => (v === null ? '—' : formatDisplay(BigInt(v), PAYMENT_DECIMALS, 2));
const last = (m: MarketDto) => plain(m.lastTradePrice ?? m.offeringPrice);
const spread = (m: MarketDto) => (m.bestBid && m.bestAsk ? plain((BigInt(m.bestAsk) - BigInt(m.bestBid)).toString()) : '—');
const NEW_WINDOW_MS = 10 * 60_000;
const isNew = (m: MarketDto) => !!m.lastOrderAt && Date.now() - new Date(m.lastOrderAt).getTime() < NEW_WINDOW_MS;

type Filter = 'all' | 'sell' | 'buy';
type Sort = 'activity' | 'name' | 'volume';
const FILTERS: [Filter, string][] = [['all', 'All'], ['sell', 'Has sell orders'], ['buy', 'Has buy orders']];

/** What a row shows that can change under the viewer's eyes: a change in any of it makes the row flash. */
const signature = (m: MarketDto) => [m.bestBid, m.bestAsk, m.bestBidQty, m.bestAskQty, m.openBuyOrders, m.openSellOrders, m.lastTradePrice].join('|');

function Book({ price, qty, tone }: { price: string | null; qty: string | null; tone: 'bid' | 'ask' }) {
  if (price === null) return <span className="text-fg-disabled">—</span>;
  return <span><span className={tone === 'bid' ? 'text-success' : 'text-danger-fg'}>{plain(price)}</span> <span className="text-fg-muted">· {qty ? Number(qty).toLocaleString() : 0}</span></span>;
}
const orders = (m: MarketDto) => (m.openBuyOrders + m.openSellOrders === 0 ? <span className="text-fg-disabled">None</span> : <span>{m.openSellOrders} sell · {m.openBuyOrders} buy</span>);

/** Dense table on desktop, stacked rows on phones. Filters and sorting answer "where is someone trading right now?". */
export function MarketsTable({ markets }: { markets: MarketDto[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('activity');

  // Flash rows whose book changed since the last refresh. The first render only records what is already there.
  const prev = useRef<Map<string, string> | null>(null);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  useEffect(() => {
    const now = new Map(markets.map((m) => [m.offeringId, signature(m)]));
    const before = prev.current; prev.current = now;
    if (!before) return;
    const changed = markets.filter((m) => before.has(m.offeringId) && before.get(m.offeringId) !== now.get(m.offeringId)).map((m) => m.offeringId);
    if (!changed.length) return;
    setFlash(new Set(changed));
    const t = setTimeout(() => setFlash(new Set()), 2500);
    return () => clearTimeout(t);
  }, [markets]);

  const rows = useMemo(() => {
    const f = markets.filter((m) => (filter === 'sell' ? m.openSellOrders > 0 : filter === 'buy' ? m.openBuyOrders > 0 : true));
    const t = (m: MarketDto) => (m.lastOrderAt ? new Date(m.lastOrderAt).getTime() : 0);
    return [...f].sort((a, b) => (sort === 'name' ? a.company.name.localeCompare(b.company.name) : sort === 'volume' ? Number(BigInt(b.volume24hValue) - BigInt(a.volume24hValue)) : t(b) - t(a) || a.company.name.localeCompare(b.company.name)));
  }, [markets, filter, sort]);

  const flashCls = (m: MarketDto) => (flash.has(m.offeringId) ? 'bg-brand-tile/40' : '');

  return (
    <Panel title="All markets" action={<span className="text-label text-fg-muted">Live. Limit orders, settled on-chain</span>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter markets" className="flex flex-wrap gap-2">
          {FILTERS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}
              className={cn('h-8 rounded-pill px-3 text-label font-medium ring-1 ring-inset transition-colors', filter === v ? 'bg-fg text-canvas ring-fg' : 'text-fg-secondary ring-border hover:bg-surface-raised')}>{label}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-label text-fg-muted">Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-8 rounded-md border border-border bg-surface-card px-2 text-label text-fg">
            <option value="activity">Latest order</option><option value="volume">24h volume</option><option value="name">Name</option>
          </select>
        </label>
      </div>

      {!rows.length ? (
        <p className="py-8 text-center text-body-sm text-fg-tertiary">{filter === 'all' ? 'No markets yet.' : `No markets have ${filter === 'sell' ? 'sell' : 'buy'} orders right now.`}</p>
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead><Tr className="h-10 hover:bg-transparent">
                <Th>Market</Th><Th numeric>Last price</Th><Th numeric>Bid · size</Th><Th numeric>Ask · size</Th><Th numeric>Spread</Th><Th numeric>Open orders</Th><Th numeric>24h volume</Th><Th><span className="sr-only">Trade</span></Th>
              </Tr></THead>
              <TBody>
                {rows.map((m) => (
                  <Tr key={m.offeringId} className={cn('cursor-pointer transition-colors duration-700', flashCls(m))} onClick={() => router.push(`/markets/${m.offeringId}`)}>
                    <Td>
                      <Link href={`/markets/${m.offeringId}`} className="flex items-center gap-3 py-2" onClick={(e) => e.stopPropagation()}>
                        <LogoTile size="sm" name={m.company.name} src={m.company.logoUrl} />
                        <span className="min-w-0"><span className="flex items-center gap-2 font-medium">{m.company.name}{isNew(m) && <StatusPill tone="success">New order</StatusPill>}</span><span className="num block text-label text-fg-muted">{m.ticker} · {m.company.sector}</span></span>
                      </Link>
                    </Td>
                    <Td numeric>{last(m)}</Td>
                    <Td numeric><Book price={m.bestBid} qty={m.bestBidQty} tone="bid" /></Td>
                    <Td numeric><Book price={m.bestAsk} qty={m.bestAskQty} tone="ask" /></Td>
                    <Td numeric>{spread(m)}</Td>
                    <Td numeric>{orders(m)}</Td>
                    <Td numeric>{formatDisplay(BigInt(m.volume24hValue), PAYMENT_DECIMALS, 0)}</Td>
                    <Td><Button asChild size="sm" variant="secondary" onClick={(e) => e.stopPropagation()}><Link href={`/markets/${m.offeringId}`}>Trade</Link></Button></Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </div>

          <ul className="divide-y divide-border md:hidden">
            {rows.map((m) => (
              <li key={m.offeringId} className={cn('transition-colors duration-700', flashCls(m))}>
                <Link href={`/markets/${m.offeringId}`} className="block">
                  <AssetRow logo={<LogoTile size="sm" name={m.company.name} src={m.company.logoUrl} />} name={m.company.name} sub={`${m.ticker} · ${m.company.sector}`} value={`${last(m)} DUSD`}
                    valueSub={<>Bid {plain(m.bestBid)} · Ask {plain(m.bestAsk)}</>} />
                  <p className="-mt-1 flex items-center gap-2 pb-3 pl-12 text-label text-fg-muted">{orders(m)}{isNew(m) && <StatusPill tone="success">New order</StatusPill>}</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
