'use client';
import { assetWords } from '@equora/shared';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Stat } from '@/components/shared/stat';
import { date, dusd, pct, shares } from '@/features/market/format';
import { useGetOfferingQuery } from '@/features/market/market-api';
import { fundedPercent } from '@/features/market/offering-list';
import { SubscribeCard } from '@/features/market/subscribe-card';

export default function OfferingPage() {
  const { id } = useParams<{ id: string }>();
  const { data: o, isLoading, error, refetch } = useGetOfferingQuery(id);
  if (isLoading) return <LoadingState label="Loading offering" />;
  if (error || !o) return <ErrorState title="Offering not found" message="It may not be open or may not exist." onRetry={refetch} />;
  const funded = fundedPercent(o), w = assetWords(o.company.assetClass);
  return (
    <>
      <PageHeader title={`${o.company.name} — ${o.ticker}`} description={o.name} actions={<><StatusBadge status={o.status} />{o.tokenContractId && <Button asChild size="sm" variant="secondary"><Link href={`/markets/${o.id}`}>Trade on market</Link></Button>}</>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label={w.priceLabel.replace(' / ', ' per ')} value={dusd(o.pricePerShare)} />
            <Stat label={w.offered} value={w.showEquityPct ? pct(o.equityBps) : `${shares(o.totalShares)} tokens`} />
            <Stat label="Raise target" value={dusd(o.offeringTarget, 0)} />
          </div>
          <Card>
            <CardTitle>Subscription progress</CardTitle>
            <Progress value={funded} aria-label={`${funded}% subscribed`} />
            <p className="num text-body-sm text-fg-tertiary">{funded}% subscribed · {shares(o.availableShares)} of {shares(o.totalShares)} {w.units} available · closes {date(o.endDate)}</p>
          </Card>
          <Card>
            <CardTitle>About {o.company.name}</CardTitle>
            <p className="text-body-sm text-fg-secondary">{o.company.description}</p>
            <Link className="text-body-sm text-brand hover:underline" href={`/companies/${o.company.slug}`}>{w.entity} profile</Link>
          </Card>
          <Card>
            <CardTitle>Verify on-chain</CardTitle>
            <dl className="space-y-2 text-label">
              <div><dt className="text-fg-muted">{w.tokenKind} contract</dt><dd className="num break-all">{o.tokenContractId}</dd></div>
              <div><dt className="text-fg-muted">Offering contract</dt><dd className="num break-all">{o.offeringContractId}</dd></div>
            </dl>
            {o.eligibilityNotes && <p className="text-body-sm text-fg-tertiary">{o.eligibilityNotes}</p>}
          </Card>
        </div>
        <SubscribeCard o={o} />
      </div>
    </>
  );
}
