'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { dusd } from '@/features/market/format';
import { useGetCompanyQuery } from '@/features/market/market-api';
import { OfferingCard } from '@/features/market/offering-list';

export default function CompanyProfile() {
  const { slug } = useParams<{ slug: string }>();
  const { data: c, isLoading, error, refetch } = useGetCompanyQuery(slug);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6">
      {isLoading ? <LoadingState label="Loading company" /> : error || !c ? <ErrorState title="Company not found" onRetry={refetch} /> : (
        <>
          <PageHeader title={c.name} description={`${c.sector} · ${c.stage}${c.foundedYear ? ` · founded ${c.foundedYear}` : ''}`} actions={c.isDemo ? <Badge tone="warning">Demo company</Badge> : undefined} />
          <Card>
            <CardTitle>About</CardTitle>
            <p className="text-body-sm text-fg-secondary">{c.description}</p>
            <div className="flex flex-wrap gap-4 text-label text-fg-muted">
              {c.valuation && <span className="num">Valuation {dusd(c.valuation, 0)}</span>}
              {c.ecosystem && <span>Ecosystem: {c.ecosystem}</span>}
            </div>
          </Card>
          <h2 className="text-h3 font-semibold">Equity offerings</h2>
          {c.offerings.length === 0 ? <p className="text-body-sm text-fg-tertiary">No public offerings yet.</p> : (
            <div className="grid gap-4 md:grid-cols-2">{c.offerings.map((o) => <OfferingCard key={o.id} o={{ ...o, company: c }} />)}</div>
          )}
          <Button asChild variant="secondary" className="self-start"><Link href="/companies">All companies</Link></Button>
        </>
      )}
    </div>
  );
}
