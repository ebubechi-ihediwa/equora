'use client';
import { Building2, SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/search-input';
import { ListHead, ListingCard, ListRow, NameCell, Pager, StatusPill } from '@/components/shared/listing';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { formatDisplay, PAYMENT_DECIMALS } from '@equora/shared';
import { cn } from '@/lib/utils';
import { useListCompaniesQuery, type CompanyDto } from './companies-api';

const SECTORS = ['AI', 'Robotics', 'Infrastructure', 'Fintech', 'DeFi', 'Gaming', 'Developer tools'];

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

const COLS = 'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[2.5rem_minmax(0,2fr)_1fr_1.2fr_8rem_1rem]';

function CompanyRow({ c, rank }: { c: CompanyDto; rank: number }) {
  return (
    <ListRow href={`/companies/${c.slug}`} cols={COLS} label={c.name}>
      <span className="num hidden text-fg-muted md:block">{rank}</span>
      <NameCell name={c.name} sub={`${c.sector} · ${c.ecosystem ?? 'Stellar'}`} logo={c.logoUrl} />
      <span className="hidden text-fg-secondary md:block">{c.stage}</span>
      <span className="num hidden md:block">{c.valuation ? `${formatDisplay(BigInt(c.valuation), PAYMENT_DECIMALS, 0)} ${c.currency}` : '—'}</span>
      <span className="hidden md:block">{c.isDemo ? <StatusPill tone="warning">Demo company</StatusPill> : <StatusPill tone="success">Listed</StatusPill>}</span>
    </ListRow>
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
    <section aria-label="Company directory">
      <ListingCard>
        <div className="flex flex-col gap-3 px-4 pt-4 md:flex-row md:items-center md:justify-between">
          <div role="group" aria-label="Filter by sector" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0">
            {['all', ...SECTORS].map((s) => <button key={s} type="button" aria-pressed={sector === s} onClick={() => pick(s)} className={chip(sector === s)}>{s === 'all' ? 'All sectors' : s}</button>)}
          </div>
          <div className="md:w-64"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search companies" label="Search companies" /></div>
        </div>
        <div className="mt-4" role="table" aria-label="Companies" aria-busy={isFetching}>
          {error ? (
            <div className="p-6"><ErrorState offline={(error as { code?: string }).code === 'NETWORK_ERROR'} title="Couldn't load companies" message={(error as { message?: string }).message} onRetry={() => void refetch()} /></div>
          ) : isLoading ? (
            <div className="space-y-px p-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-[73px] animate-pulse rounded-md bg-surface-raised/60" />)}</div>
          ) : data && data.items.length === 0 ? (
            <div className="p-6">{filtered
              ? <EmptyState icon={SearchX} title="No companies match your search" description="Try a different name or clear the sector filter." action={<Button variant="secondary" size="sm" onClick={() => { setQ(''); pick('all'); }}>Clear filters</Button>} />
              : <EmptyState icon={Building2} title="No companies are listed yet" description="Approved companies appear here once an issuer's profile has been reviewed." />}</div>
          ) : (
            <>
              <ListHead cols={COLS}><span className="hidden md:block">#</span><span>Company</span><span className="hidden md:block">Stage</span><span className="hidden md:block">Valuation</span><span className="hidden md:block">Status</span><span className="hidden md:block" /></ListHead>
              <div className={cn(isFetching && 'opacity-70 transition-opacity')}>
                {data?.items.map((c, i) => <CompanyRow key={c.id} c={c} rank={(page - 1) * data.pageSize + i + 1} />)}
              </div>
              {data && data.total > data.pageSize && <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
            </>
          )}
        </div>
      </ListingCard>
    </section>
  );
}
