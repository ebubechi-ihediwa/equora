'use client';
import { assetWords } from '@equora/shared';
import { ArrowDown, ArrowUp } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Accordion, DetailCard, KeyValueRows } from '@/components/shared/detail';
import { Avatar, StatusPill } from '@/components/shared/listing';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { dusd, shares } from '@/features/market/format';
import { useGetCompanyQuery } from '@/features/market/market-api';
import { OrderBook, TradeTape } from '@/features/trading/order-book';
import { MyOrders, MyTrades } from '@/features/trading/my-activity';
import { OrderForm } from '@/features/trading/order-form';
import { PriceChart } from '@/features/trading/price-chart';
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

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-6 gap-y-4 xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_488px]">
      <div className="flex min-w-0 flex-col gap-4 xl:col-start-1">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
          <Avatar name={m.company.name} src={company?.logoUrl} />
          <h1 className="text-[clamp(1.75rem,3vw,2.285rem)] font-bold leading-tight tracking-[-0.02em]">
            <span className="font-medium">{m.company.name}</span> <span className="font-medium text-fg-muted">{m.ticker}</span>
          </h1>
          <div className="self-start"><StatusPill tone={m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? 'success' : 'neutral'}>{m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? 'Last settled trade' : 'Offering price'}</StatusPill></div>
        </div>

        <section className={`flex flex-col gap-5 rounded-card p-6 ring-1 ring-inset ring-border ${tint}`} aria-label="Price">
          <div>
            <p className="num text-[clamp(2.25rem,4vw,3rem)] font-medium leading-[1.05] tracking-[-0.03em]">{dusd(m.lastTradePrice ?? m.offeringPrice)}</p>
            <p className={`mt-1 flex items-center gap-1 font-mono text-[14px] ${tone === 'up' ? 'text-brand' : tone === 'down' ? 'text-danger-fg' : 'text-fg-muted'}`}>
              {tone === 'up' && <ArrowUp className="size-3.5" aria-hidden />}{tone === 'down' && <ArrowDown className="size-3.5" aria-hidden />}
              {last !== null ? `${changeLabel(last, base)} vs offering price` : 'No settled trades yet'}
            </p>
          </div>
          <PriceChart trades={tape?.settled ?? []} tone={tone} />
        </section>
      </div>

      <div className="xl:sticky xl:top-[50px] xl:col-start-2 xl:row-span-2 xl:row-start-1"><OrderForm offeringId={id} ticker={m.ticker} refPrice={m.offeringPrice} units={assetWords(m.company.assetClass).units} /></div>

      <div className="flex min-w-0 flex-col gap-4 xl:col-start-1">
        {company && <DetailCard title="About"><p className="text-body-sm text-fg-secondary">{company.description}</p><p className="text-label text-fg-muted">{company.sector} · {company.stage}</p></DetailCard>}
        <DetailCard title="Statistics">
          <KeyValueRows className="grid gap-x-6 sm:grid-cols-2" rows={[
            ['Offering price', dusd(m.offeringPrice)], ['Best bid', m.bestBid ? dusd(m.bestBid) : '—'], ['Best ask', m.bestAsk ? dusd(m.bestAsk) : '—'], ['Settled trades (24h)', String(m.trades24h)],
            [`${assetWords(m.company.assetClass).units.replace(/^./, (c) => c.toUpperCase())} traded (24h)`, m.trades24h ? shares(m.volume24hShares) : '—'], ['Volume (24h)', m.trades24h ? dusd(m.volume24hValue, 0) : '—'],
          ]} />
        </DetailCard>
        <OrderBook id={id} />
        <MyOrders offeringId={id} />
        <MyTrades offeringId={id} />
        <TradeTape id={id} />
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
    </div>
  );
}
