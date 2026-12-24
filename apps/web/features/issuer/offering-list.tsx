'use client';
import { FilePlus2, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { date, dusd, shares } from '../market/format';
import { useIssuerOfferingsQuery, useSubmitOfferingMutation, type OfferingDto } from '../market/market-api';
import { pctOf } from './dashboard';
import { useDeleteOfferingMutation, useIssuerDashboardQuery } from './issuer-api';

const msg = (e: unknown) => (e as { data?: { message?: string }; message?: string })?.data?.message ?? (e as { message?: string })?.message ?? 'Something went wrong.';
const LIVE = ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'];

export function OfferingList() {
  const { data, isLoading, error, refetch } = useIssuerOfferingsQuery();
  const { data: dash } = useIssuerDashboardQuery();
  const [submit] = useSubmitOfferingMutation(); const [del, { isLoading: deleting }] = useDeleteOfferingMutation();
  const [confirm, setConfirm] = useState<OfferingDto | null>(null);
  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState onRetry={refetch} />;
  if (!data?.length) return <EmptyState icon={FilePlus2} title="No offerings yet" description="Once your company is approved, create an offering with our guided steps." action={<Button asChild><Link href="/issuer/offerings/new">Create an offering</Link></Button>} />;
  return (
    <div className="space-y-4">
      {data.map((o) => {
        const d = dash?.offerings.find((x) => x.id === o.id); const editable = ['DRAFT', 'REJECTED'].includes(o.status); const p = d ? pctOf(d.sold, d.totalShares) : 0;
        return (
          <Card key={o.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><Link href={`/issuer/offerings/${o.id}`} className="text-body font-semibold hover:underline"><span className="num">{o.ticker}</span> · {o.name}</Link>
                <p className="text-label text-fg-muted">{o.company.name} · {shares(o.totalShares)} shares @ {dusd(o.pricePerShare)} · {date(o.startDate)} → {date(o.endDate)}</p></div>
              <StatusBadge status={o.status} />
            </div>
            {LIVE.includes(o.status) && d && (<div><Progress value={p} label={`${o.ticker} ${p}% subscribed`} /><p className="mt-1.5 text-label text-fg-muted"><span className="num">{dusd(d.raised, 0)}</span> raised of {dusd(d.target, 0)} · {d.investors} investors</p></div>)}
            {o.status === 'APPROVED' && <p className="text-label text-fg-muted">Approved. An admin opens it once the Testnet contracts are deployed and verified.</p>}
            {o.reviewNote && o.status === 'REJECTED' && <p className="rounded-md bg-danger/10 p-3 text-body-sm text-danger-fg">Reviewer note: {o.reviewNote}</p>}
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="secondary"><Link href={`/issuer/offerings/${o.id}`}>Open</Link></Button>
              {editable && <Button asChild size="sm" variant="secondary"><Link href={`/issuer/offerings/${o.id}/edit`}><Pencil aria-hidden /> {o.status === 'REJECTED' ? 'Fix terms' : 'Edit'}</Link></Button>}
              {editable && <Button size="sm" onClick={() => submit(o.id).unwrap().then(() => toast.success('Submitted for review')).catch((e) => toast.error(msg(e)))}>Submit for review</Button>}
              {o.status === 'DRAFT' && <Button size="sm" variant="ghost" onClick={() => setConfirm(o)}><Trash2 aria-hidden /> Delete</Button>}
            </div>
          </Card>
        );
      })}
      <Dialog open={!!confirm} onOpenChange={(x) => !x && setConfirm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {confirm?.ticker}?</DialogTitle><DialogDescription>This draft offering will be removed permanently.</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirm(null)}>Keep it</Button>
            <Button variant="danger" loading={deleting} onClick={() => confirm && del(confirm.id).unwrap().then(() => { toast.success('Draft deleted'); setConfirm(null); }).catch((e) => toast.error(msg(e)))}>Delete draft</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
