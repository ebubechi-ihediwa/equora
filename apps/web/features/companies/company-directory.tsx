'use client';
import { Building2, LayoutGrid, List, SearchX } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchInput } from '@/components/ui/search-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CardSkeleton, EmptyState, ErrorState } from '@/components/shared/states';
import { formatDisplay, PAYMENT_DECIMALS } from '@equora/shared';
import { cn } from '@/lib/utils';
import { useListCompaniesQuery, type CompanyDto } from './companies-api';

const SECTORS = ['AI', 'Robotics', 'Infrastructure', 'Fintech', 'DeFi', 'Gaming', 'Developer tools'];

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Issuer-supplied logo URLs are arbitrary remote hosts, so next/image's allow-list can't apply. */
function CompanyLogo({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-10 rounded-md object-cover" />;
}

function CompanyCard({ c, layout }: { c: CompanyDto; layout: 'grid' | 'list' }) {
  return (
    <Card className={cn('transition-colors hover:border-fg-disabled', layout === 'list' && 'flex-row items-center gap-5')}>
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-tile text-brand">
          {c.logoUrl ? <CompanyLogo src={c.logoUrl} /> : <Building2 className="size-5" aria-hidden />}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-body font-semibold">{c.name}</h3>
          <p className="text-label text-fg-muted">{c.sector} · {c.stage}</p>
        </div>
      </div>
      <p className={cn('line-clamp-2 text-body-sm text-fg-tertiary', layout === 'list' && 'flex-1')}>{c.description}</p>
      <div className={cn('flex items-center justify-between gap-3', layout === 'list' && 'shrink-0')}>
        <div className="flex flex-wrap items-center gap-2">
          {c.isDemo && <Badge tone="warning">Demo company</Badge>}
          {c.valuation && <span className="num text-label text-fg-secondary">Valuation {formatDisplay(BigInt(c.valuation), PAYMENT_DECIMALS, 0)} {c.currency}</span>}
        </div>
        <Button asChild variant="secondary" size="sm"><Link href={`/companies/${c.slug}`}>View</Link></Button>
      </div>
    </Card>
  );
}

export function CompanyDirectory() {
  const [q, setQ] = useState('');
  const [sector, setSector] = useState<string>('all');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const dq = useDebounced(q);
  const filtered = !!dq || sector !== 'all';
  const { data, isLoading, isFetching, error, refetch } = useListCompaniesQuery({ q: dq || undefined, sector: sector === 'all' ? undefined : sector });

  return (
    <section className="flex flex-col gap-5" aria-label="Company directory">
      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput value={q} onChange={setQ} placeholder="Search companies" label="Search companies" />
        <Select value={sector} onValueChange={setSector}>
          <SelectTrigger className="sm:w-52" aria-label="Filter by sector"><SelectValue placeholder="All sectors" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All sectors</SelectItem>{SECTORS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex gap-1 rounded-md border border-border bg-surface-deep p-1" role="group" aria-label="Layout">
          {(['grid', 'list'] as const).map((l) => (
            <Button key={l} variant={layout === l ? 'secondary' : 'ghost'} size="sm" aria-pressed={layout === l} aria-label={`${l} layout`} onClick={() => setLayout(l)}>
              {l === 'grid' ? <LayoutGrid aria-hidden /> : <List aria-hidden />}
            </Button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState offline={(error as { code?: string }).code === 'NETWORK_ERROR'} title="Couldn't load companies" message={(error as { message?: string }).message} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} />)}</div>
      ) : data && data.items.length === 0 ? (
        filtered
          ? <EmptyState icon={SearchX} title="No companies match your search" description="Try a different name or clear the sector filter." action={<Button variant="secondary" size="sm" onClick={() => { setQ(''); setSector('all'); }}>Clear filters</Button>} />
          : <EmptyState icon={Building2} title="No companies are listed yet" description="Approved companies appear here once an issuer's profile has been reviewed." />
      ) : (
        <div className={cn('grid gap-4', layout === 'grid' ? 'sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1', isFetching && 'opacity-70 transition-opacity')} aria-busy={isFetching}>
          {data?.items.map((c) => <CompanyCard key={c.id} c={c} layout={layout} />)}
        </div>
      )}
    </section>
  );
}
