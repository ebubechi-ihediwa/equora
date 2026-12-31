'use client';
import { Building2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/search-input';
import { AssetCard, AssetRow, Carousel, LogoTile, Panel } from '@/components/shared/asset';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { useListCompaniesQuery } from '@/features/companies/companies-api';
import { formatDisplay, PAYMENT_DECIMALS, assetWords } from '@equora/shared';
import { cn } from '@/lib/utils';
import { date, dusd } from './format';
import { TestnetCatalog } from './testnet-catalog';
import { fundedPercent } from './offering-list';
import { useListOfferingsQuery } from './market-api';

const SECTORS = ['AI', 'Robotics', 'Infrastructure', 'Fintech', 'DeFi', 'Gaming', 'Developer tools'];

export function Discover() {
  const { data, isLoading, error, refetch } = useListOfferingsQuery();
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('all');
  const { data: companies } = useListCompaniesQuery({ q: q || undefined, sector: sector === 'all' ? undefined : sector });
  const offerings = data?.items ?? [];
  const target = offerings.reduce((a, o) => a + BigInt(o.offeringTarget), 0n);
  const closing = [...offerings].sort((a, b) => +new Date(a.endDate) - +new Date(b.endDate));
  const stats: [string, string][] = [
    ['Open offerings', data ? String(offerings.length) : '—'],
    ['Companies', companies ? String(companies.total) : '—'],
    ['Sectors', companies ? String(new Set(companies.items.map((c) => c.sector)).size) : '—'],
  ];
  const chip = (on: boolean) => cn('h-8 shrink-0 rounded-pill px-3 text-label font-medium transition-colors', on ? 'bg-surface-raised text-fg ring-1 ring-inset ring-border' : 'text-fg-muted hover:text-fg');

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-6 py-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-body-sm text-fg-muted">Capital being raised</p>
          <h1 className="num mt-1 text-[clamp(2.5rem,5vw,3.75rem)] font-medium leading-none tracking-[-0.035em]">{data ? formatDisplay(target, PAYMENT_DECIMALS, 0) : '—'} <span className="text-fg-muted">DUSD</span></h1>
          <p className="mt-2 text-label text-fg-tertiary">Sum of offering targets across open offerings</p>
        </div>
        <dl className="flex gap-8">{stats.map(([k, v]) => <div key={k}><dd className="num text-[24px] font-medium leading-none">{v}</dd><dt className="mt-1 text-label text-fg-muted">{k}</dt></div>)}</dl>
      </header>

      {error ? <ErrorState message="Could not load offerings." onRetry={refetch} /> : isLoading ? <div className="h-52 animate-pulse rounded-card bg-surface-card" /> : !offerings.length ? (
        <EmptyState icon={Building2} title="No open offerings yet" description="Approved issuers' offerings appear here once they are opened." />
      ) : (
        <Carousel title="Open offerings">
          {offerings.map((o, i) => (
            <AssetCard key={o.id} highlight={i === 0} logo={<LogoTile name={o.company.name} src={o.company.logoUrl} />} name={o.company.name}
              facts={<>{dusd(o.pricePerShare)} / {assetWords(o.company.assetClass).unit} <span className="text-fg-disabled">|</span> {fundedPercent(o)}% funded</>}
              actions={<><Button asChild size="sm" className="w-full"><Link href={`/offerings/${o.id}`}>Invest</Link></Button><Button asChild size="sm" variant="secondary" className="w-full"><Link href={`/companies/${o.company.slug}`}>Learn more</Link></Button></>} />
          ))}
        </Carousel>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Panel title="Closing soon" action={<span className="text-label text-fg-muted">by end date</span>}>
          {closing.length === 0 ? <p className="text-body-sm text-fg-tertiary">No open offerings.</p> : (
            <ul className="divide-y divide-border">{closing.slice(0, 6).map((o) => (
              <li key={o.id}><Link href={`/offerings/${o.id}`} className="-mx-2 block rounded-card px-2 transition-colors hover:bg-surface-raised/50">
                <AssetRow logo={<LogoTile size="sm" name={o.company.name} src={o.company.logoUrl} />} name={o.company.name} sub={`${o.ticker} · ${o.company.stage}`} value={date(o.endDate)} valueSub={`${fundedPercent(o)}% funded`} />
              </Link></li>
            ))}</ul>
          )}
        </Panel>
        <Panel title="Companies" action={<div className="w-44"><SearchInput value={q} onChange={setQ} placeholder="Search" label="Search companies" /></div>}>
          <div role="group" aria-label="Filter by sector" className="-mx-1 mb-2 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
            {['all', ...SECTORS].map((s) => <button key={s} type="button" aria-pressed={sector === s} onClick={() => setSector(s)} className={chip(sector === s)}>{s === 'all' ? 'All' : s}</button>)}
          </div>
          {!companies?.items.length ? <p className="py-4 text-body-sm text-fg-tertiary">{companies ? 'No companies match.' : 'Loading…'}</p> : (
            <ul className="divide-y divide-border">{companies.items.slice(0, 6).map((c) => (
              <li key={c.id}><Link href={`/companies/${c.slug}`} className="-mx-2 block rounded-card px-2 transition-colors hover:bg-surface-raised/50">
                <AssetRow logo={<LogoTile size="sm" name={c.name} src={c.logoUrl} />} name={c.name} sub={`${c.sector} · ${c.stage}`} value={c.assetClass === 'PROJECT' ? 'Supporter tokens' : c.valuation ? formatDisplay(BigInt(c.valuation), PAYMENT_DECIMALS, 0) : '—'} valueSub={c.assetClass === 'PROJECT' ? 'Backed with' : 'Valuation (DUSD)'} />
              </Link></li>
            ))}</ul>
          )}
        </Panel>
      </div>
      <Link href="/real-assets" className="text-label text-brand hover:underline">See real assets on Stellar mainnet (reference only) →</Link>
      <TestnetCatalog />
    </div>
  );
}
