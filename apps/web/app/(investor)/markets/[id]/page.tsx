'use client';
import { useParams } from 'next/navigation';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Stat } from '@/components/shared/stat';
import { dusd } from '@/features/market/format';
import { OrderBook, TradeTape } from '@/features/trading/order-book';
import { MyOrders, MyTrades } from '@/features/trading/my-activity';
import { OrderForm } from '@/features/trading/order-form';
import { useMarketsQuery } from '@/features/trading/trading-api';

export default function MarketPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch } = useMarketsQuery();
  const m = data?.find((x) => x.offeringId === id);
  if (isLoading) return <LoadingState label="Loading market" />;
  if (error || !m) return <ErrorState title="Market not found" onRetry={refetch} />;
  return (
    <>
      <PageHeader title={`${m.company.name} · ${m.ticker}`} description={m.name} />
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Indicative price" value={dusd(m.lastTradePrice ?? m.offeringPrice)} hint={m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? 'Last settled trade' : 'Offering price — no settled trades yet'} />
        <Stat label="Best bid" value={m.bestBid ? dusd(m.bestBid) : '—'} />
        <Stat label="Best ask" value={m.bestAsk ? dusd(m.bestAsk) : '—'} />
        <Stat label="24h settled trades" value={String(m.trades24h)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6"><OrderBook id={id} /><MyOrders offeringId={id} /><MyTrades offeringId={id} /><TradeTape id={id} /></div>
        <OrderForm offeringId={id} ticker={m.ticker} refPrice={m.offeringPrice} />
      </div>
    </>
  );
}
