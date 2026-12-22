'use client';
import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { dusd, shares } from './format';
import { useCreateCompanyMutation, useCreateOfferingMutation, useIssuerCompaniesQuery, useIssuerOfferingsQuery, useSubmitCompanyMutation, useSubmitOfferingMutation } from './market-api';

const msg = (e: unknown) => (e as { message?: string })?.message ?? 'Something went wrong.';

function FormDialog({ open, onOpenChange, title, description, fields, submitLabel, onSubmit }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; submitLabel: string;
  fields: { name: string; label: string; hint?: string; type?: string; required?: boolean; defaultValue?: string }[]; onSubmit: (v: Record<string, string>) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr(null);
          const v = Object.fromEntries([...new FormData(e.currentTarget).entries()].filter(([, x]) => String(x).trim() !== '').map(([k, x]) => [k, String(x).trim()]));
          try { await onSubmit(v); onOpenChange(false); } catch (x) { setErr(msg(x)); } finally { setBusy(false); }
        }}>
          {fields.map((f) => <Field key={f.name} id={`f-${f.name}`} label={f.label} hint={f.hint}><Input id={`f-${f.name}`} name={f.name} type={f.type} required={f.required} defaultValue={f.defaultValue} /></Field>)}
          {err && <p role="alert" className="text-body-sm text-danger-fg">{err}</p>}
          <Button type="submit" loading={busy} className="w-full">{submitLabel}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function IssuerPanel() {
  const { data: companies, isLoading, error, refetch } = useIssuerCompaniesQuery();
  const { data: offerings } = useIssuerOfferingsQuery();
  const [createCompany] = useCreateCompanyMutation(); const [submitCompany] = useSubmitCompanyMutation();
  const [createOffering] = useCreateOfferingMutation(); const [submitOffering] = useSubmitOfferingMutation();
  const [newCo, setNewCo] = useState(false); const [offFor, setOffFor] = useState<string | null>(null);
  const [dates] = useState(() => ({ start: new Date().toISOString().slice(0, 10), end: new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10) }));

  return (
    <div className="space-y-5">
      <div className="flex justify-end"><Button onClick={() => setNewCo(true)}>Add company</Button></div>
      {isLoading ? <LoadingState /> : error ? <ErrorState onRetry={refetch} /> : !companies?.length ? (
        <EmptyState icon={Building2} title="No companies yet" description="Add your company, submit it for review, then create an equity offering once it is approved." />
      ) : companies.map((c) => (
        <Card key={c.id}>
          <div className="flex items-start justify-between gap-3">
            <div><CardTitle>{c.name}</CardTitle><p className="text-label text-fg-muted">{c.sector} · {c.stage}</p></div><StatusBadge status={c.status} />
          </div>
          {c.reviewNote && c.status === 'REJECTED' && <p className="text-body-sm text-danger-fg">Reviewer note: {c.reviewNote}</p>}
          <div className="flex flex-wrap gap-2">
            {['DRAFT', 'REJECTED'].includes(c.status) && <Button size="sm" onClick={() => submitCompany(c.id).unwrap().then(() => toast.success('Submitted for review')).catch((e) => toast.error(msg(e)))}>Submit for review</Button>}
            {c.status === 'APPROVED' && <Button size="sm" variant="secondary" onClick={() => setOffFor(c.id)}>Create offering</Button>}
          </div>
          {offerings?.filter((o) => o.companyId === c.id).map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3 text-body-sm">
              <div><span className="num font-medium">{o.ticker}</span> · {shares(o.totalShares)} shares @ {dusd(o.pricePerShare)}
                {o.status === 'APPROVED' && <p className="text-label text-fg-muted">Approved. An admin opens it once the Testnet contracts are deployed and verified.</p>}
                {o.reviewNote && o.status === 'REJECTED' && <p className="text-label text-danger-fg">Reviewer note: {o.reviewNote}</p>}</div>
              <div className="flex items-center gap-2"><StatusBadge status={o.status} />
                {['DRAFT', 'REJECTED'].includes(o.status) && <Button size="sm" onClick={() => submitOffering(o.id).unwrap().then(() => toast.success('Submitted for review')).catch((e) => toast.error(msg(e)))}>Submit</Button>}</div>
            </div>
          ))}
        </Card>
      ))}
      <FormDialog open={newCo} onOpenChange={setNewCo} title="Add company" description="Your company is private until an admin approves it." submitLabel="Create company"
        fields={[{ name: 'name', label: 'Name', required: true }, { name: 'description', label: 'Description', hint: 'At least 20 characters', required: true }, { name: 'sector', label: 'Sector', required: true }, { name: 'stage', label: 'Stage', required: true, defaultValue: 'Seed' }, { name: 'website', label: 'Website' }]}
        onSubmit={(v) => createCompany(v).unwrap()} />
      <FormDialog open={!!offFor} onOpenChange={(o) => !o && setOffFor(null)} title="Create equity offering" description="Prices are in DUSD (demo dollars)." submitLabel="Create offering"
        fields={[{ name: 'name', label: 'Offering name', required: true }, { name: 'ticker', label: 'Ticker', hint: '2–6 capital letters', required: true }, { name: 'totalShares', label: 'Total shares', required: true }, { name: 'pricePerShare', label: 'Price per share (DUSD)', required: true },
          { name: 'equityBps', label: 'Equity offered (basis points)', hint: '100 = 1%', required: true }, { name: 'minimumSubscription', label: 'Minimum shares' }, { name: 'maximumSubscription', label: 'Maximum shares per investor' },
          { name: 'startDate', label: 'Opens', type: 'date', required: true, defaultValue: dates.start }, { name: 'endDate', label: 'Closes', type: 'date', required: true, defaultValue: dates.end }]}
        onSubmit={(v) => createOffering({ ...v, companyId: offFor, equityBps: Number(v.equityBps) }).unwrap()} />
    </div>
  );
}
