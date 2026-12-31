'use client';
import { assetWords } from '@equora/shared';
import { Landmark } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/badge';
import { CardSkeleton, EmptyState, ErrorState } from '@/components/shared/states';
import { date, dusd, pct, shares } from './format';
import { useListOfferingsQuery, type OfferingDto } from './market-api';

export function fundedPercent(o: Pick<OfferingDto, 'totalShares' | 'availableShares'>): number {
  const total = BigInt(o.totalShares);
  return total === 0n ? 0 : Number(((total - BigInt(o.availableShares)) * 10_000n) / total) / 100; // bigint math, 2 decimals, display only
}

export function OfferingCard({ o }: { o: OfferingDto }) {
  const funded = fundedPercent(o), w = assetWords(o.company.assetClass);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-body font-semibold">{o.company.name}</h3>
          <p className="text-label text-fg-muted"><span className="num">{o.ticker}</span> · {o.company.sector} · {o.company.stage}</p>
        </div>
        <StatusBadge status={o.status} />
      </div>
      <dl className="grid grid-cols-3 gap-3 text-body-sm">
        <div><dt className="text-label text-fg-muted">{w.priceLabel}</dt><dd className="num font-medium">{dusd(o.pricePerShare)}</dd></div>
        <div><dt className="text-label text-fg-muted">{w.offered}</dt><dd className="num font-medium">{w.showEquityPct ? pct(o.equityBps) : shares(o.totalShares)}</dd></div>
        <div><dt className="text-label text-fg-muted">Closes</dt><dd className="num font-medium">{date(o.endDate)}</dd></div>
      </dl>
      <div className="space-y-1.5">
        <Progress value={funded} aria-label={`${funded}% subscribed`} />
        <p className="num text-label text-fg-muted">{shares(o.availableShares)} of {shares(o.totalShares)} {w.units} available</p>
      </div>
      <Button asChild size="sm"><Link href={`/offerings/${o.id}`}>View offering</Link></Button>
    </Card>
  );
}

export function OfferingList() {
  const { data, isLoading, error, refetch } = useListOfferingsQuery();
  if (isLoading) return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>;
  if (error) return <ErrorState message="Could not load offerings." onRetry={refetch} />;
  if (!data?.items.length) return <EmptyState icon={Landmark} title="No open offerings yet" description="Approved issuers' offerings appear here once they are opened." />;
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.items.map((o) => <OfferingCard key={o.id} o={o} />)}</div>;
}
