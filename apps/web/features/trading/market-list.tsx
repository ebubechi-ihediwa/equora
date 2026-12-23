'use client';
import { CandlestickChart } from 'lucide-react';
import { ListHead, ListingCard, ListRow, NameCell, StatusPill } from '@/components/shared/listing';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { dusd, shares } from '@/features/market/format';
import { useMarketsQuery } from './trading-api';

const COLS = 'grid-cols-[2rem_minmax(11rem,2fr)_1.4fr_1fr_1fr_1.6fr_1rem]';

export function MarketList() {
  const { data, isLoading, error, refetch } = useMarketsQuery(undefined, { pollingInterval: 15000, skipPollingIfUnfocused: true });
  if (isLoading) return <LoadingState label="Loading markets" />;
  if (error) return <ErrorState onRetry={refetch} />;
  if (!data?.length) return <EmptyState icon={CandlestickChart} title="No markets yet" description="A market opens for each equity token once its offering is live." />;
  return (
    <ListingCard>
      <div role="table" aria-label="Markets" className="overflow-x-auto">
        <div className="min-w-[44rem]">
          <ListHead cols={COLS}><span>#</span><span>Market</span><span>Indicative price</span><span>Best bid</span><span>Best ask</span><span>24h volume</span><span /></ListHead>
          {data.map((m, i) => (
            <ListRow key={m.offeringId} href={`/markets/${m.offeringId}`} cols={COLS} label={`${m.company.name} ${m.ticker}`}>
              <span className="num text-fg-muted">{i + 1}</span>
              <NameCell name={m.company.name} sub={m.ticker} />
              <div><p className="num font-medium">{dusd(m.lastTradePrice ?? m.offeringPrice)}</p><div className="mt-1">{m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? <StatusPill tone="success">Last settled trade</StatusPill> : <StatusPill>Offering price</StatusPill>}</div></div>
              <span className="num">{m.bestBid ? dusd(m.bestBid) : '—'}</span>
              <span className="num">{m.bestAsk ? dusd(m.bestAsk) : '—'}</span>
              <span className="num text-fg-secondary">{m.trades24h ? `${shares(m.volume24hShares)} sh · ${dusd(m.volume24hValue, 0)}` : 'No settled trades'}</span>
            </ListRow>
          ))}
        </div>
      </div>
    </ListingCard>
  );
}
