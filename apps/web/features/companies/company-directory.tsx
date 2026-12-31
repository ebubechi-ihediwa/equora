'use client';
import { Building2, SearchX } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/search-input';
import { Avatar, Pager, StatusPill } from '@/components/shared/listing';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { formatDisplay, PAYMENT_DECIMALS, assetWords } from '@equora/shared';
import { cn } from '@/lib/utils';
import { useListCompaniesQuery, type CompanyDto } from './companies-api';

const SECTORS = ['AI', 'Robotics', 'Infrastructure', 'Fintech', 'DeFi', 'Gaming', 'Developer tools'];

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="flex items-start justify-between gap-4 text-label"><dt className="shrink-0 text-fg-muted">{k}</dt><dd className="text-right text-fg-secondary">{children}</dd></div>;
}

function CompanyCard({ c }: { c: CompanyDto }) {
  const w = assetWords(c.assetClass);
  return (
    <Link href={`/companies/${c.slug}`} className="group flex h-full flex-col rounded-[8px] bg-surface-card p-5 ring-1 ring-inset ring-border transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-surface-raised">
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={c.name} src={c.logoUrl} />
          <h3 className="line-clamp-2 text-[17px] font-medium leading-tight tracking-[-0.015em]">{c.name}</h3>
        </div>
        <span className="shrink-0 text-micro text-fg-muted">{c.sector}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        {w.entity === 'Project' ? <div><p className="text-micro text-fg-muted">Backed with</p><p className="mt-1 text-[22px] font-medium leading-none tracking-[-0.02em]">Supporter tokens</p></div> : <div><p className="text-micro text-fg-muted">{w.valuation} (DUSD)</p><p className="num mt-1 text-[22px] font-medium leading-none tracking-[-0.02em]">{c.valuation ? formatDisplay(BigInt(c.valuation), PAYMENT_DECIMALS, 0) : '—'}</p></div>}
        <div><p className="text-micro text-fg-muted">{w.showStage ? 'Stage' : 'Type'}</p><p className="mt-1 text-[22px] font-medium leading-none tracking-[-0.02em]">{c.stage}</p></div>
      </div>
      <dl className="mt-5 space-y-2.5 border-t border-border pt-4">
        <Row k="Ecosystem">{c.ecosystem ?? 'Stellar'}</Row>
        {w.showFounded && c.foundedYear ? <Row k="Founded">{c.foundedYear}</Row> : null}
        <Row k="Status"><StatusPill tone="success">Listed</StatusPill></Row>
      </dl>
    </Link>
  );
}

/** Page header: big title on the left, live directory stats on the right, short accent rule underneath. */
export function CompaniesHeader() {
  const { data } = useListCompaniesQuery({});
  const items = data?.items ?? [];
  const stats = [
    ['Companies', data ? String(data.total) : '—'],
    ['Sectors', data ? String(new Set(items.map((c) => c.sector)).size) : '—'],
    ['Ecosystems', data ? String(new Set(items.map((c) => c.ecosystem ?? 'Stellar')).size) : '—'],
  ];
  return (
    <header className="relative border-b border-border pb-8 pt-12">
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <h1 className="max-w-xl text-balance text-[clamp(2rem,3.6vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.04em]">Access tokenised equity <span className="text-fg-muted">on Equora</span></h1>
        <dl className="flex gap-10">
          {stats.map(([k, v]) => <div key={k}><dt className="text-label text-fg-muted">{k}</dt><dd className="num mt-1 text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-none tracking-[-0.03em]">{v}</dd></div>)}
        </dl>
      </div>
      <span aria-hidden className="absolute -bottom-px left-0 h-0.5 w-24 bg-brand" />
    </header>
  );
}

export function CompanyDirectory() {
  const [q, setQ] = useState('');
  const [sector, setSector] = useState<string>('all');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const filtered = !!dq || sector !== 'all';
  const { data, isLoading, isFetching, error, refetch } = useListCompaniesQuery({ q: dq || undefined, sector: sector === 'all' ? undefined : sector, page });
  const chip = (active: boolean) => cn('h-9 shrink-0 rounded-pill px-3.5 text-body-sm font-medium transition-colors', active ? 'bg-surface-raised text-fg ring-1 ring-inset ring-border' : 'text-fg-muted hover:text-fg');
  const pick = (v: string) => { setSector(v); setPage(1); };

  return (
    <section aria-label="Company directory" className="py-10">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div><h2 className="text-[22px] font-medium tracking-[-0.02em]">Companies and projects raising on Equora</h2><p className="mt-1 text-label text-fg-muted">Subscribe in a primary offering, then trade what you hold</p></div>
        <div className="md:w-64"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search companies" label="Search companies" /></div>
      </div>
      <div role="group" aria-label="Filter by sector" className="-mx-5 mb-6 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
        {['all', ...SECTORS].map((s) => <button key={s} type="button" aria-pressed={sector === s} onClick={() => pick(s)} className={chip(sector === s)}>{s === 'all' ? 'All sectors' : s}</button>)}
      </div>
      {error ? (
        <ErrorState offline={(error as { code?: string }).code === 'NETWORK_ERROR'} title="Couldn't load companies" message={(error as { message?: string }).message} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-[8px] bg-surface-card" />)}</div>
      ) : data && data.items.length === 0 ? (
        filtered
          ? <EmptyState icon={SearchX} title="No companies match your search" description="Try a different name or clear the sector filter." action={<Button variant="secondary" size="sm" onClick={() => { setQ(''); pick('all'); }}>Clear filters</Button>} />
          : <EmptyState icon={Building2} title="No companies are listed yet" description="Approved companies appear here once an issuer's profile has been reviewed." />
      ) : (
        <>
          <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', isFetching && 'opacity-70 transition-opacity')} aria-busy={isFetching}>
            {data?.items.map((c) => <CompanyCard key={c.id} c={c} />)}
          </div>
          {data && data.total > data.pageSize && <div className="mt-6 overflow-hidden rounded-[8px] ring-1 ring-inset ring-border"><Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} /></div>}
        </>
      )}
    </section>
  );
}
