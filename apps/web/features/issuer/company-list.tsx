'use client';
import { Building2, CheckCircle2, Circle, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { useIssuerCompaniesQuery, useSubmitCompanyMutation, type CompanyDetail } from '../market/market-api';
import { useDeleteCompanyMutation, type ChecklistItem } from './issuer-api';

const msg = (e: unknown) => (e as { data?: { message?: string }; message?: string })?.data?.message ?? (e as { message?: string })?.message ?? 'Something went wrong.';
type Row = CompanyDetail & { checklist?: ChecklistItem[] };

export function CompanyList() {
  const { data, isLoading, error, refetch } = useIssuerCompaniesQuery();
  const [submit] = useSubmitCompanyMutation(); const [del, { isLoading: deleting }] = useDeleteCompanyMutation();
  const [confirm, setConfirm] = useState<Row | null>(null);
  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState onRetry={refetch} />;
  if (!data?.length) return <EmptyState icon={Building2} title="No companies yet" description="Set up your company profile with our guided steps. It takes a few minutes and you can save a draft any time." action={<Button asChild><Link href="/issuer/companies/new">Set up a company</Link></Button>} />;
  return (
    <div className="space-y-4">
      {(data as Row[]).map((c) => {
        const editable = ['DRAFT', 'REJECTED'].includes(c.status); const done = c.checklist?.filter((i) => i.done).length ?? 0;
        return (
          <Card key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><CardTitle>{c.name}</CardTitle><p className="text-label text-fg-muted">{c.sector} · {c.stage}</p></div><StatusBadge status={c.status} />
            </div>
            {c.reviewNote && c.status === 'REJECTED' && <p className="rounded-md bg-danger/10 p-3 text-body-sm text-danger-fg">Reviewer note: {c.reviewNote}</p>}
            {c.checklist && editable && (
              <div><p className="mb-1.5 text-label text-fg-muted">Profile {done} of {c.checklist.length} complete</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">{c.checklist.map((i) => <li key={i.key} className="flex items-center gap-1.5 text-label">{i.done ? <CheckCircle2 className="size-3.5 text-success" aria-hidden /> : <Circle className="size-3.5 text-fg-disabled" aria-hidden />}<span className={i.done ? '' : 'text-fg-muted'}>{i.label}</span></li>)}</ul></div>
            )}
            <div className="flex flex-wrap gap-2">
              {editable && <Button asChild size="sm" variant="secondary"><Link href={`/issuer/companies/${c.id}/edit`}><Pencil aria-hidden /> {c.status === 'REJECTED' ? 'Fix & resubmit' : 'Continue editing'}</Link></Button>}
              {editable && <Button size="sm" onClick={() => submit(c.id).unwrap().then(() => toast.success('Submitted for review')).catch((e) => toast.error(msg(e)))}>Submit for review</Button>}
              {c.status === 'APPROVED' && <Button asChild size="sm"><Link href={`/issuer/offerings/new?company=${c.id}`}><Plus aria-hidden /> Create offering</Link></Button>}
              {c.status === 'PENDING_REVIEW' && <span className="self-center text-label text-fg-muted">In review. We’ll notify you.</span>}
              {c.status === 'DRAFT' && !c.offerings.length && <Button size="sm" variant="ghost" onClick={() => setConfirm(c)}><Trash2 aria-hidden /> Delete</Button>}
            </div>
          </Card>
        );
      })}
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {confirm?.name}?</DialogTitle><DialogDescription>This draft will be removed permanently. This cannot be undone.</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirm(null)}>Keep it</Button>
            <Button variant="danger" loading={deleting} onClick={() => confirm && del(confirm.id).unwrap().then(() => { toast.success('Draft deleted'); setConfirm(null); }).catch((e) => toast.error(msg(e)))}>Delete draft</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
