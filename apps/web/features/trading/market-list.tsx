'use client';
import { CandlestickChart } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { StatusPill } from '@/components/shared/listing';
import { AssetCard, AssetRow, Carousel, LogoTile, Panel } from '@/components/shared/asset';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { formatDisplay, PAYMENT_DECIMALS } from '@equora/shared';
import { useMarketsQuery, type MarketDto } from './trading-api';

const plain = (v: string) => formatDisplay(BigInt(v), PAYMENT_DECIMALS, 2);
const price = (m: MarketDto) => plain(m.lastTradePrice ?? m.offeringPrice);

/** Big 24h volume on the left, market counts on the right. */
function MarketsHeader({ markets }: { markets: MarketDto[] | undefined }) {
  const volume = markets?.reduce((sum, m) => sum + BigInt(m.volume24hValue), 0n);
  const trades = markets?.reduce((sum, m) => sum + m.trades24h, 0);
  const stats: [string, string][] = [
    ['Markets', markets ? String(markets.length) : '—'],
    ['Settled trades (24h)', trades !== undefined ? String(trades) : '—'],
  ];
  return (
    <header className="flex flex-col gap-6 py-2 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="text-body-sm text-fg-muted">24h volume</p>
        <h1 className="num mt-1 text-[clamp(2.5rem,5vw,3.75rem)] font-medium leading-none tracking-[-0.035em]">{volume !== undefined ? formatDisplay(volume, PAYMENT_DECIMALS, 0) : '—'} <span className="text-fg-muted">DUSD</span></h1>
        <p className="mt-2 text-label text-fg-tertiary">Prices come only from real settled trades.</p>
      </div>
      <dl className="flex gap-8">{stats.map(([k, v]) => <div key={k}><dd className="num text-[24px] font-medium leading-none">{v}</dd><dt className="mt-1 text-label text-fg-muted">{k}</dt></div>)}</dl>
    </header>
  );
}

export function MarketList() {
  const { data, isLoading, error, refetch } = useMarketsQuery(undefined, { pollingInterval: 15000, skipPollingIfUnfocused: true });
  return (
    <div className="flex flex-col gap-4">
      <MarketsHeader markets={data} />
      {isLoading ? <LoadingState label="Loading markets" />
        : error ? <ErrorState onRetry={refetch} />
        : !data?.length ? <EmptyState icon={CandlestickChart} title="No markets yet" description="A market opens for each equity token once its offering is live." />
        : (
          <>
            <Carousel title="Popular markets">
              {data.map((m, i) => (
                <AssetCard key={m.offeringId} highlight={i === 0} logo={<LogoTile name={m.company.name} src={m.company.logoUrl} />} name={m.company.name}
                  facts={<>{price(m)} DUSD <span className="text-fg-disabled">|</span> {m.trades24h ? `${m.trades24h} trades 24h` : 'No trades yet'}</>}
                  actions={<><Button asChild size="sm" className="w-full"><Link href={`/markets/${m.offeringId}`}>Trade</Link></Button><Button asChild size="sm" variant="secondary" className="w-full"><Link href={`/companies/${m.company.slug}`}>Learn more</Link></Button></>} />
              ))}
            </Carousel>
            <Panel title="All markets" action={<span className="text-label text-fg-muted">Limit orders, settled on-chain</span>}>
              <ul className="divide-y divide-border">
                {data.map((m) => (
                  <li key={m.offeringId}><Link href={`/markets/${m.offeringId}`} className="-mx-2 block rounded-card px-2 transition-colors hover:bg-surface-raised/50">
                    <AssetRow logo={<LogoTile size="sm" name={m.company.name} src={m.company.logoUrl} />} name={m.company.name} sub={`${m.ticker} · ${m.company.sector}`} value={`${price(m)} DUSD`}
                      valueSub={<>Bid {m.bestBid ? plain(m.bestBid) : '—'} · Ask {m.bestAsk ? plain(m.bestAsk) : '—'}</>}
                      trailing={<span className="hidden sm:block">{m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? <StatusPill tone="success">Last trade</StatusPill> : <StatusPill>Offering price</StatusPill>}</span>} />
                  </Link></li>
                ))}
              </ul>
            </Panel>
          </>
        )}
    </div>
  );
}
