'use client';
import { Check, ExternalLink, HelpCircle, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/label';
import { SearchInput } from '@/components/ui/search-input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState, LoadingState } from '@/components/shared/states';
import type { CompanyDto } from '../companies/companies-api';
import { date, dusd, dusdExact, pct, shares } from '../market/format';
import { useAdminCompaniesQuery, useAdminEligibilityQuery, useAdminOfferingsQuery, useReviewCompanyMutation, useReviewEligibilityMutation, useReviewOfferingMutation, type EligibilityDto, type OfferingDto } from '../market/market-api';
import { useAdminTour, type TourStep } from './tour';
import { ago, errMsg } from './util';

const STEPS: TourStep[] = [
  { element: '[data-tour="rv-tabs"]', title: 'Three queues', description: 'Companies, offerings and investor eligibility. The number is how many are waiting for you.', side: 'bottom' },
  { element: '[data-tour="rv-search"]', title: 'Find things fast', description: 'Search by name, ticker or wallet within the open queue.', side: 'bottom' },
  { element: '[data-tour="rv-first"]', title: 'Review in full', description: 'Open “Review details” to see the whole profile or the exact terms before you decide.', side: 'top' },
  { element: '[data-tour="rv-actions"]', title: 'Decide with a reason', description: 'Approving is one click. Rejecting needs a note: the issuer sees it and can fix and resubmit.', side: 'top' },
];

const textarea = 'min-h-20 w-full rounded-md border border-border bg-surface-deep px-3 py-2 text-body-sm text-fg placeholder:text-fg-muted focus-visible:border-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand';

type Target = { kind: 'company'; item: CompanyDto } | { kind: 'offering'; item: OfferingDto } | { kind: 'investor'; item: EligibilityDto };

function CompanyDetails({ c }: { c: CompanyDto }) {
  const p = c.profile;
  return (
    <div className="space-y-3 text-body-sm">
      <p className="text-fg-secondary">{c.description}</p>
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {([['Sector', c.sector], ['Stage', c.stage], ['Asset', c.assetClass ?? 'EQUITY'], ...(c.assetClass === 'PROJECT' ? [['Payout account', c.payoutAddress ?? 'MISSING'], ['Repository', p?.repoUrl ?? 'MISSING'], ['Licence', p?.license ?? '—']] as [string, string][] : []), ['Founded', c.foundedYear ? String(c.foundedYear) : '—'], ['Valuation', c.valuation ? dusd(c.valuation, 0) : 'Undisclosed'], ['HQ', p?.headquarters ?? '—']] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-border py-1"><dt className="shrink-0 text-fg-muted">{k}</dt><dd className="min-w-0 break-all text-right">{v}</dd></div>)}
      </dl>
      {c.assetClass === 'PROJECT' && <p className="rounded-md border border-warning/40 p-2 text-label text-warning">Project review: confirm the maintainers control this repository and own the payout account, and that the token statement does not promise ownership or returns. The payout account cannot change after approval.</p>}
      {p?.tokenPromise && <div><p className="mb-1 text-label font-medium text-fg-muted">Supporter token statement</p><p>{p.tokenPromise}</p></div>}
      {c.website && <a href={c.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand underline">{c.website}<ExternalLink className="size-3" aria-hidden /></a>}
      {p?.founders?.length ? <div><p className="mb-1 text-label font-medium text-fg-muted">Team</p><ul className="space-y-1">{p.founders.map((f) => <li key={f.name}><b>{f.name}</b>, {f.role}{f.bio ? ` — ${f.bio}` : ''}</li>)}</ul></div> : <p className="text-label text-warning">No team listed.</p>}
      {p?.metrics?.length ? <div><p className="mb-1 text-label font-medium text-fg-muted">Metrics</p><p>{p.metrics.map((m) => `${m.label}: ${m.value}`).join(' · ')}</p></div> : null}
      {p?.milestones?.length ? <div><p className="mb-1 text-label font-medium text-fg-muted">Milestones</p><ul className="space-y-0.5">{p.milestones.map((m) => <li key={m.title}>{m.date && <span className="num text-fg-muted">{m.date} · </span>}{m.title}</li>)}</ul></div> : null}
    </div>
  );
}

function OfferingDetails({ o }: { o: OfferingDto }) {
  const isProject = o.company.assetClass === 'PROJECT';
  const target = BigInt(o.offeringTarget); const val = !isProject && o.equityBps ? (target * 10_000n) / BigInt(o.equityBps) : null;
  return (
    <dl className="grid gap-x-6 gap-y-1 text-body-sm sm:grid-cols-2">
      {([['Company', `${o.company.name} (${o.company.status})`], ['Ticker', o.ticker], ['Shares', shares(o.totalShares)], ['Price', dusd(o.pricePerShare)], ['Raise target', dusd(o.offeringTarget, 0)], ...(isProject ? [['Offered as', 'Supporter tokens (not equity)']] as [string, string][] : [['Equity offered', pct(o.equityBps)], ['Implied valuation', val ? dusd(val, 0) : '—']] as [string, string][]),
        ['Per investor', `${shares(o.minimumSubscription ?? '1')} – ${shares(o.maximumSubscription ?? o.totalShares)}`], ['Window', `${date(o.startDate)} → ${date(o.endDate)}`], ['Eligibility', o.eligibilityNotes ?? 'Standard']] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-border py-1"><dt className="text-fg-muted">{k}</dt><dd className="num text-right">{v}</dd></div>)}
    </dl>
  );
}

function DecisionDialog({ target, onClose }: { target: Target | null; onClose: () => void }) {
  const [note, setNote] = useState(''); const [busy, setBusy] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [rc] = useReviewCompanyMutation(); const [ro] = useReviewOfferingMutation(); const [re] = useReviewEligibilityMutation();
  if (!target) return null;
  const label = target.kind === 'company' ? target.item.name : target.kind === 'offering' ? `${target.item.ticker} · ${target.item.name}` : target.item.user?.displayName ?? 'Investor';
  async function decide(d: 'APPROVE' | 'REJECT') {
    if (d === 'REJECT' && note.trim().length < 3) { toast.error('Add a short reason so the issuer knows what to change.'); return; }
    setBusy(d);
    try {
      const n = note.trim() || undefined;
      if (target!.kind === 'company') await rc({ id: target!.item.id, decision: d, note: n }).unwrap();
      else if (target!.kind === 'offering') await ro({ id: target!.item.id, decision: d, note: n }).unwrap();
      else { const r = await re({ id: target!.item.id, decision: d, reason: n }).unwrap(); if (d === 'APPROVE') toast.message(r.onChainSynced ? 'Synced on-chain' : 'On-chain sync will complete at subscription'); }
      toast.success(d === 'APPROVE' ? `${label} approved${target!.kind === 'offering' ? '. Deploying contracts…' : ''}` : `${label} rejected`); setNote(''); onClose();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(null); }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{label}</DialogTitle><DialogDescription>Review everything before deciding. Your decision is audited and the issuer is notified.</DialogDescription></DialogHeader>
        {target.kind === 'company' && <CompanyDetails c={target.item} />}
        {target.kind === 'offering' && <OfferingDetails o={target.item} />}
        {target.kind === 'investor' && <div className="space-y-1 text-body-sm"><p>{target.item.user?.email}</p><p className="num break-all text-fg-muted">{target.item.walletAddress}</p><StatusBadge status={target.item.eligibilityStatus} /></div>}
        <Field id="rv-note" label="Note to the applicant" hint="Required when rejecting. Optional when approving."><textarea id="rv-note" className={textarea} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button variant="danger" loading={busy === 'REJECT'} disabled={!!busy} onClick={() => void decide('REJECT')}><X aria-hidden /> Reject</Button>
          <Button loading={busy === 'APPROVE'} disabled={!!busy} onClick={() => void decide('APPROVE')}><Check aria-hidden /> Approve</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ReviewCenter() {
  const params = useSearchParams(); const [tab, setTab] = useState(params.get('tab') ?? 'companies');
  const [q, setQ] = useState(''); const [target, setTarget] = useState<Target | null>(null);
  const { data: allCompanies, isLoading } = useAdminCompaniesQuery();
  const { data: allOfferings } = useAdminOfferingsQuery();
  const { data: allElig } = useAdminEligibilityQuery();
  // Unfiltered queries share one cache entry with the optimistic review updates, so a decision empties its row instantly.
  const companies = allCompanies?.filter((c) => c.status === 'PENDING_REVIEW');
  const offerings = allOfferings?.filter((o) => o.status === 'PENDING_REVIEW');
  const elig = allElig?.filter((e) => e.eligibilityStatus === 'PENDING');
  const tour = useAdminTour('admin-reviews', STEPS, true);
  const f = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const cs = companies?.filter((c) => f(c.name) || f(c.sector)) ?? [];
  const os = offerings?.filter((o) => f(o.ticker) || f(o.name) || f(o.company.name)) ?? [];
  const es = elig?.filter((e) => f(e.user?.displayName ?? '') || f(e.walletAddress) || f(e.user?.email ?? '')) ?? [];
  const hint = <p className="text-label text-fg-muted">Approve to move forward, or reject with a note so they can fix and resubmit.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div data-tour="rv-search" className="w-full max-w-sm"><SearchInput value={q} onChange={setQ} placeholder="Search this queue" label="Search this queue" /></div>
        <Button variant="secondary" size="sm" onClick={() => void tour()}><HelpCircle aria-hidden /> How reviewing works</Button>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList data-tour="rv-tabs">
          <TabsTrigger value="companies">Companies ({companies?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="offerings">Offerings ({offerings?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="investors">Investors ({elig?.length ?? 0})</TabsTrigger>
        </TabsList>
        {isLoading && <LoadingState />}
        <TabsContent value="companies" className="space-y-3">
          {!cs.length ? <EmptyState title={q ? 'No matches' : 'Nothing to review'} description="Submitted companies appear here." /> : cs.map((c, i) => (
            <Card key={c.id} data-tour={i === 0 ? 'rv-first' : undefined}><div className="flex items-start justify-between gap-3"><div><CardTitle>{c.name}</CardTitle><p className="text-label text-fg-muted">{c.sector} · {c.stage}</p></div><StatusBadge status={c.status} /></div>
              <p className="line-clamp-2 text-body-sm text-fg-secondary">{c.description}</p>
              <div data-tour={i === 0 ? 'rv-actions' : undefined} className="flex flex-wrap gap-2"><Button size="sm" onClick={() => setTarget({ kind: 'company', item: c })}>Review details</Button></div></Card>))}
          {hint}
        </TabsContent>
        <TabsContent value="offerings" className="space-y-3">
          {!os.length ? <EmptyState title={q ? 'No matches' : 'Nothing to review'} description="Submitted offerings appear here." /> : os.map((o) => (
            <Card key={o.id}><div className="flex items-start justify-between gap-3"><div><CardTitle>{o.company.name} — <span className="num">{o.ticker}</span></CardTitle><p className="num text-label text-fg-muted">{shares(o.totalShares)} shares @ {dusd(o.pricePerShare)} · target {dusd(o.offeringTarget, 0)}</p></div><StatusBadge status={o.status} /></div>
              {o.company.status !== 'APPROVED' && <p className="text-label text-warning">The company itself is {o.company.status.toLowerCase().replace('_', ' ')}.</p>}
              <div className="flex gap-2"><Button size="sm" onClick={() => setTarget({ kind: 'offering', item: o })}>Review terms</Button></div></Card>))}
          <p className="text-label text-fg-muted">After you approve an offering, Equora deploys and verifies its Testnet contracts and opens it automatically.</p>
        </TabsContent>
        <TabsContent value="investors" className="space-y-3">
          {!es.length ? <EmptyState title={q ? 'No matches' : 'No requests'} description="Investor eligibility requests appear here." /> : es.map((e) => (
            <Card key={e.id}><div className="flex items-start justify-between gap-3"><div><CardTitle>{e.user?.displayName ?? 'Investor'}</CardTitle><p className="text-label text-fg-muted">{e.user?.email}</p><p className="num break-all text-label text-fg-muted">{e.walletAddress}</p></div><StatusBadge status={e.eligibilityStatus} /></div>
              <div className="flex gap-2"><Button size="sm" onClick={() => setTarget({ kind: 'investor', item: e })}>Review request</Button><span className="self-center text-label text-fg-muted">{e.onChainSyncedAt ? `Synced ${ago(e.onChainSyncedAt)}` : 'Not yet synced on-chain'}</span></div></Card>))}
          {hint}
        </TabsContent>
      </Tabs>
      <DecisionDialog key={target?.item.id ?? 'none'} target={target} onClose={() => setTarget(null)} />
    </div>
  );
}
