'use client';
import { assetWords } from '@equora/shared';
import { ArrowDown, ArrowUp } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, DetailCard, KeyValueRows } from '@/components/shared/detail';
import { Avatar, StatusPill } from '@/components/shared/listing';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { dusd, shares } from '@/features/market/format';
import { useGetCompanyQuery } from '@/features/market/market-api';
import { OrderBook, TradeTape } from '@/features/trading/order-book';
import { MyOrders, MyTrades } from '@/features/trading/my-activity';
import { OrderForm } from '@/features/trading/order-form';
import { PriceChart } from '@/features/trading/price-chart';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setMarketTab, type MarketTab } from '@/store/ui-slice';
import { useMarketsQuery, useTapeQuery } from '@/features/trading/trading-api';

const FAQ = [
  { q: 'Is a match the same as a trade?', a: 'No. A match only pairs two orders. It becomes a trade once both wallets sign and the ledger confirms the settlement. Prices here come only from settled trades.' },
  { q: 'Who signs a settlement?', a: 'The buyer and the seller each approve their own part of one atomic contract call in their own wallet. The platform pays the fee but cannot change the call.' },
  { q: 'What is DUSD?', a: 'A free demo dollar from the Equora faucet on Stellar Testnet. It is not USDC and has no value.' },
];

/** Signed whole-percent change from integer basis points (display only). */
function changeLabel(last: bigint, base: bigint): string {
  if (base === 0n) return '—';
  const bps = ((last - base) * 10000n) / base;
  const abs = bps < 0n ? -bps : bps;
  return `${bps < 0n ? '−' : '+'}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}%`;
}

export default function MarketPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const tab = useAppSelector((st) => st.ui.marketTab);
  const { data, isLoading, error, refetch } = useMarketsQuery();
  const m = data?.find((x) => x.offeringId === id);
  const { data: tape } = useTapeQuery(id, { pollingInterval: 8000, skipPollingIfUnfocused: true });
  const { data: company } = useGetCompanyQuery(m?.company.slug ?? '', { skip: !m });
  if (isLoading) return <LoadingState label="Loading market" />;
  if (error || !m) return <ErrorState title="Market not found" onRetry={refetch} />;

  const last = m.lastTradePrice ? BigInt(m.lastTradePrice) : null;
  const base = BigInt(m.offeringPrice);
  const tone = last === null || last === base ? 'flat' : last > base ? 'up' : 'down';
  const tint = tone === 'up' ? 'bg-brand/10' : tone === 'down' ? 'bg-danger/15' : 'bg-surface-card';
  const others = (data ?? []).filter((x) => x.offeringId !== id).slice(0, 4);

  const units = assetWords(m.company.assetClass).units;
  const spreadVal = m.bestBid && m.bestAsk ? BigInt(m.bestAsk) - BigInt(m.bestBid) : null;
  const stat = (label: string, value: React.ReactNode) => <div className="min-w-0"><dt className="text-label text-fg-muted">{label}</dt><dd className="num mt-0.5 truncate text-body font-medium">{value}</dd></div>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <Avatar name={m.company.name} src={company?.logoUrl} />
          <h1 className="text-[clamp(1.5rem,2.6vw,2rem)] font-bold leading-tight tracking-[-0.02em]"><span className="font-medium">{m.company.name}</span> <span className="font-medium text-fg-muted">{m.ticker}</span></h1>
        </div>
        <StatusPill tone={m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? 'success' : 'neutral'}>{m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? 'Last settled trade' : 'Offering price'}</StatusPill>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-card bg-surface-card p-4 ring-1 ring-inset ring-border sm:grid-cols-3 lg:grid-cols-6">
        <div className="col-span-2 min-w-0 sm:col-span-1"><dt className="text-label text-fg-muted">Last price</dt><dd className="num mt-0.5 text-[24px] font-medium leading-none tracking-[-0.02em]">{dusd(m.lastTradePrice ?? m.offeringPrice)}</dd>
          <p className={`mt-1 flex items-center gap-1 font-mono text-label ${tone === 'up' ? 'text-brand' : tone === 'down' ? 'text-danger-fg' : 'text-fg-muted'}`}>{tone === 'up' && <ArrowUp className="size-3" aria-hidden />}{tone === 'down' && <ArrowDown className="size-3" aria-hidden />}{last !== null ? `${changeLabel(last, base)} vs offering` : 'No settled trades yet'}</p></div>
        {stat('Best bid', m.bestBid ? <span className="text-success">{dusd(m.bestBid)}</span> : '—')}
        {stat('Best ask', m.bestAsk ? <span className="text-danger-fg">{dusd(m.bestAsk)}</span> : '—')}
        {stat('Spread', spreadVal !== null ? dusd(spreadVal.toString()) : '—')}
        {stat('Volume (24h)', m.trades24h ? dusd(m.volume24hValue, 0) : '—')}
        {stat('Trades (24h)', String(m.trades24h))}
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px_380px]">
        <section className={`flex min-w-0 flex-col gap-3 rounded-card p-5 ring-1 ring-inset ring-border xl:col-start-1 ${tint}`} aria-label="Price chart">
          <PriceChart trades={tape?.settled ?? []} tone={tone} />
        </section>
        <div className="min-w-0 xl:col-start-2 xl:row-start-1"><OrderBook id={id} /></div>
        <div className="xl:sticky xl:top-[50px] xl:col-start-3 xl:row-span-2 xl:row-start-1"><OrderForm offeringId={id} ticker={m.ticker} refPrice={m.offeringPrice} units={units} /></div>

        <div className="min-w-0 xl:col-span-2 xl:col-start-1 xl:row-start-2">
          <Tabs value={tab} onValueChange={(v) => dispatch(setMarketTab(v as MarketTab))}>
            <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
              <TabsTrigger value="orders">My orders</TabsTrigger>
              <TabsTrigger value="executions">My executions</TabsTrigger>
              <TabsTrigger value="trades">Market trades</TabsTrigger>
              <TabsTrigger value="about">About</TabsTrigger>
            </TabsList>
            <TabsContent value="orders"><MyOrders offeringId={id} /></TabsContent>
            <TabsContent value="executions"><MyTrades offeringId={id} /></TabsContent>
            <TabsContent value="trades"><TradeTape id={id} /></TabsContent>
            <TabsContent value="about" className="space-y-4">
              {company && <DetailCard title="About"><p className="text-body-sm text-fg-secondary">{company.description}</p><p className="text-label text-fg-muted">{company.sector} · {company.stage}</p></DetailCard>}
              <DetailCard title="Statistics">
                <KeyValueRows className="grid gap-x-6 sm:grid-cols-2" rows={[
                  ['Offering price', dusd(m.offeringPrice)], [`${units.replace(/^./, (c) => c.toUpperCase())} traded (24h)`, m.trades24h ? shares(m.volume24hShares) : '—'],
                  ['Open sell orders', String(m.openSellOrders)], ['Open buy orders', String(m.openBuyOrders)],
                ]} />
              </DetailCard>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <DetailCard title="FAQs"><Accordion items={FAQ} /></DetailCard>
      {others.length > 0 && (
        <DetailCard title="Other markets">
          <ul className="grid gap-3 sm:grid-cols-2">{others.map((o) => (
            <li key={o.offeringId}><Link href={`/markets/${o.offeringId}`} className="flex flex-col gap-1 rounded-card bg-canvas p-4 transition-colors hover:bg-surface-raised"><span className="text-[21px] font-bold tracking-[-0.01em]">{o.company.name}</span><span className="num text-label text-fg-muted">{o.ticker} · {dusd(o.lastTradePrice ?? o.offeringPrice)}</span></Link></li>
          ))}</ul>
          <p className="text-micro text-fg-muted">Demo assets on Stellar Testnet. Not investment advice.</p>
        </DetailCard>
      )}
    </div>
  );
}
