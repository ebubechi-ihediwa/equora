'use client';
import { CandlestickChart } from 'lucide-react';
import Link from 'next/link';
import { Avatar, StatusPill } from '@/components/shared/listing';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { dusd, shares } from '@/features/market/format';
import { formatDisplay, PAYMENT_DECIMALS } from '@equora/shared';
import { useMarketsQuery, type MarketDto } from './trading-api';

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="flex items-start justify-between gap-4 text-label"><dt className="shrink-0 text-fg-muted">{k}</dt><dd className="num text-right text-fg-secondary">{children}</dd></div>;
}

const plain = (v: string) => formatDisplay(BigInt(v), PAYMENT_DECIMALS, 2);

function MarketCard({ m }: { m: MarketDto }) {
  return (
    <Link href={`/markets/${m.offeringId}`} className="group flex h-full flex-col rounded-[8px] bg-surface-card p-5 ring-1 ring-inset ring-border transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-surface-raised">
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={m.company.name} />
          <h3 className="line-clamp-2 text-[17px] font-medium leading-tight tracking-[-0.015em]">{m.company.name}</h3>
        </div>
        <span className="num shrink-0 text-micro text-fg-muted">{m.ticker}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div><p className="text-micro text-fg-muted">Indicative price (DUSD)</p><p className="num mt-1 text-[22px] font-medium leading-none tracking-[-0.02em]">{plain(m.lastTradePrice ?? m.offeringPrice)}</p></div>
        <div><p className="text-micro text-fg-muted">24h volume (DUSD)</p><p className="num mt-1 text-[22px] font-medium leading-none tracking-[-0.02em]">{m.trades24h ? formatDisplay(BigInt(m.volume24hValue), PAYMENT_DECIMALS, 0) : '—'}</p></div>
      </div>
      <dl className="mt-5 space-y-2.5 border-t border-border pt-4">
        <Row k="Best bid">{m.bestBid ? dusd(m.bestBid) : '—'}</Row>
        <Row k="Best ask">{m.bestAsk ? dusd(m.bestAsk) : '—'}</Row>
        <Row k="24h shares traded">{m.trades24h ? shares(m.volume24hShares) : 'No settled trades'}</Row>
        <Row k="Price source">{m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? <StatusPill tone="success">Last settled trade</StatusPill> : <StatusPill>Offering price</StatusPill>}</Row>
      </dl>
    </Link>
  );
}

/** Title on the left, live market stats on the right, short accent rule underneath. */
function MarketsHeader({ markets }: { markets: MarketDto[] | undefined }) {
  const volume = markets?.reduce((sum, m) => sum + BigInt(m.volume24hValue), 0n);
  const trades = markets?.reduce((sum, m) => sum + m.trades24h, 0);
  const stats: [string, string][] = [
    ['Markets', markets ? String(markets.length) : '—'],
    ['Settled trades (24h)', trades !== undefined ? String(trades) : '—'],
    ['Volume (24h, DUSD)', volume !== undefined ? formatDisplay(volume, PAYMENT_DECIMALS, 0) : '—'],
  ];
  return (
    <header className="relative border-b border-border pb-8">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <h1 className="text-balance text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[1.05] tracking-[-0.04em]">Trade tokenised equity <span className="text-fg-muted">on Equora</span></h1>
          <p className="mt-3 text-body-sm text-fg-tertiary">Secondary trading of demo equity tokens on Stellar Testnet. Prices come only from real settled trades.</p>
        </div>
        <dl className="flex gap-8 sm:gap-10">
          {stats.map(([k, v]) => <div key={k}><dt className="text-label text-fg-muted">{k}</dt><dd className="num mt-1 text-[clamp(1.5rem,2.6vw,2.25rem)] font-medium leading-none tracking-[-0.03em]">{v}</dd></div>)}
        </dl>
      </div>
      <span aria-hidden className="absolute -bottom-px left-0 h-0.5 w-24 bg-brand" />
    </header>
  );
}

export function MarketList() {
  const { data, isLoading, error, refetch } = useMarketsQuery(undefined, { pollingInterval: 15000, skipPollingIfUnfocused: true });
  return (
    <div className="flex flex-col gap-8">
      <MarketsHeader markets={data} />
      {isLoading ? <LoadingState label="Loading markets" />
        : error ? <ErrorState onRetry={refetch} />
        : !data?.length ? <EmptyState icon={CandlestickChart} title="No markets yet" description="A market opens for each equity token once its offering is live." />
        : (
          <section aria-label="Markets">
            <div className="mb-6"><h2 className="text-[22px] font-medium tracking-[-0.02em]">Open markets</h2><p className="mt-1 text-label text-fg-muted">Place limit orders; every trade settles on-chain once both wallets sign</p></div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.map((m) => <MarketCard key={m.offeringId} m={m} />)}</div>
          </section>
        )}
    </div>
  );
}
