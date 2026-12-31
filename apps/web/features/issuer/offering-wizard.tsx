'use client';
import { CalendarClock, FileCheck2, Rocket, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, UnitInput } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { EmptyState, LoadingState } from '@/components/shared/states';
import { date, dusd, dusdExact, shares } from '../market/format';
import { useCreateOfferingMutation, useIssuerCompaniesQuery, useSubmitOfferingMutation, type OfferingDto } from '../market/market-api';
import { useUpdateOfferingMutation } from './issuer-api';
import { addDays, emptyOffering, offeringMath, offeringPayload, validateOfferingStep, type Errors, type OfferingForm } from './forms';
import { CoachPanel, NativeSelect, Stepper, useWizardTour, WizardNav, type WizardStep } from './wizard';

const STEPS: WizardStep[] = [
  { id: 'identity', title: 'Identity', summary: 'Which company, and what to call the offering.', coach: ['The ticker is how investors find and trade your shares. It must be unique and cannot change after approval.', 'Name the round plainly: “Seed round”, “Series A”.', 'Only approved companies can create offerings.'] },
  { id: 'terms', title: 'Terms', summary: 'How many shares, at what price, for how much of the company.', coach: ['Price × shares is the most you can raise. The preview works it out as you type.', '“Equity offered” is the share of the company these shares represent. We derive the implied valuation from it.', 'Set a minimum so tiny orders don’t clog the book, and a maximum so no one investor takes everything.'] },
  { id: 'schedule', title: 'Schedule', summary: 'When investors can subscribe, and who may.', coach: ['Most raises run 30 to 90 days. A deadline creates urgency.', 'The opening date is a target: an admin opens the offering after contracts are deployed and verified.', 'Investors must pass eligibility review before subscribing. Use the notes to tell them what you expect.'] },
  { id: 'review', title: 'Review', summary: 'Confirm the numbers, then save or send for review.', coach: ['Terms cannot be edited after you submit, so check them now.', 'You can save a draft and come back any time.', 'After approval an admin deploys the Testnet contracts and opens the offering.'] },
];
const PROJECT_COACH: Record<string, Pick<WizardStep, 'summary' | 'coach'>> = {
  identity: { summary: 'Which project, and what to call the round.', coach: ['The ticker is how supporters find and trade your tokens. It must be unique and cannot change after approval.', 'Name the round plainly: “Supporter round”, “Launch round”.', 'Only approved projects can create offerings.'] },
  terms: { summary: 'How many supporter tokens, and at what price.', coach: ['Price × tokens is the most you can raise. The preview works it out as you type.', 'Supporter tokens are not equity, so there is no ownership percentage to state.', 'Set a minimum so tiny orders don’t clog the book, and a maximum so no one supporter takes everything.'] },
};
const msg = (e: unknown) => (e as { data?: { message?: string }; message?: string })?.data?.message ?? (e as { message?: string })?.message ?? 'Something went wrong.';

export function formFromOffering(o: OfferingDto): OfferingForm {
  return {
    companyId: o.companyId, name: o.name, ticker: o.ticker, totalShares: o.totalShares, pricePerShare: dusdExact(o.pricePerShare), equityPct: (o.equityBps / 100).toString(),
    minimumSubscription: o.minimumSubscription ?? '', maximumSubscription: o.maximumSubscription && o.maximumSubscription !== o.totalShares ? o.maximumSubscription : '',
    startDate: o.startDate.slice(0, 10), endDate: o.endDate.slice(0, 10), eligibilityNotes: o.eligibilityNotes ?? '',
  };
}

function Summary({ f, company, project }: { f: OfferingForm; company?: string; project?: boolean }) {
  const m = offeringMath(f);
  const days = f.startDate && f.endDate ? Math.round((+new Date(f.endDate) - +new Date(f.startDate)) / 86_400_000) : null;
  return (
    <Card data-tour="wiz-preview" className="gap-3">
      <span className="text-label text-fg-muted">Offering preview</span>
      <div><CardTitle>{f.ticker || 'TICKER'} <span className="font-normal text-fg-muted">· {f.name || 'Offering name'}</span></CardTitle><p className="text-label text-fg-muted">{company ?? 'Choose a company'}</p></div>
      <dl className="grid grid-cols-2 gap-2 text-body-sm">
        <div className="rounded-md bg-surface-raised p-2"><dt className="text-label text-fg-muted">{project ? 'Price / token' : 'Price / share'}</dt><dd className="num font-semibold">{m ? dusd(m.price) : '—'}</dd></div>
        <div className="rounded-md bg-surface-raised p-2"><dt className="text-label text-fg-muted">{project ? 'Tokens' : 'Shares'}</dt><dd className="num font-semibold">{m ? shares(m.shares) : '—'}</dd></div>
        <div className="rounded-md bg-surface-raised p-2"><dt className="text-label text-fg-muted">Raise up to</dt><dd className="num font-semibold">{m ? dusd(m.target, 0) : '—'}</dd></div>
        {!project && <div className="rounded-md bg-surface-raised p-2"><dt className="text-label text-fg-muted">Implied valuation</dt><dd className="num font-semibold">{m?.impliedValuation ? dusd(m.impliedValuation, 0) : '—'}</dd></div>}
      </dl>
      {!project && m?.bps && <p className="text-label text-fg-muted">Offers {(m.bps / 100).toString()}% of the company.</p>}
      {days !== null && days > 0 && <p className="text-label text-fg-muted">Runs {days} days, {date(f.startDate)} to {date(f.endDate)}.</p>}
    </Card>
  );
}

/** Create or edit an equity offering in four guided steps, saved as a draft as the user moves on. */
export function OfferingWizard({ existing, companyId }: { existing?: OfferingDto; companyId?: string }) {
  const router = useRouter();
  const { data: companies, isLoading } = useIssuerCompaniesQuery();
  const approved = companies?.filter((c) => c.status === 'APPROVED') ?? [];
  const [form, setForm] = useState<OfferingForm>(() => (existing ? formFromOffering(existing) : emptyOffering(companyId ?? '')));
  const [id, setId] = useState<string | null>(existing?.id ?? null);
  const [step, setStep] = useState(0); const [reached, setReached] = useState(existing ? STEPS.length - 1 : 0);
  const [errors, setErrors] = useState<Errors>({}); const [busy, setBusy] = useState(false); const [serverErr, setServerErr] = useState<string | null>(null);
  const [createOffering] = useCreateOfferingMutation(); const [updateOffering] = useUpdateOfferingMutation(); const [submitOffering] = useSubmitOfferingMutation();
  const tour = useWizardTour('offering-wizard', !existing);
  const set = <K extends keyof OfferingForm>(k: K, v: OfferingForm[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => { if (!e[k]) return e; const { [k]: _, ...rest } = e; return rest; }); };
  const last = step === STEPS.length - 1;
  const company = companies?.find((c) => c.id === form.companyId)?.name;
  const project = companies?.find((c) => c.id === form.companyId)?.assetClass === 'PROJECT';
  const cur: WizardStep = { ...STEPS[step]!, ...(project ? PROJECT_COACH[STEPS[step]!.id] : {}) };

  async function save(): Promise<string> {
    const { companyId: _c, ...rest } = offeringPayload(form, project);
    if (id) { await updateOffering({ id, body: rest }).unwrap(); return id; }
    const o = await createOffering(offeringPayload(form, project)).unwrap(); setId(o.id); return o.id;
  }

  async function next() {
    const e = validateOfferingStep(step, form, project); setErrors(e); setServerErr(null);
    if (Object.keys(e).length) { document.getElementById(`o-${Object.keys(e)[0]}`)?.focus(); return; }
    setBusy(true);
    try { if (step >= 1) await save(); setStep(step + 1); setReached((r) => Math.max(r, step + 1)); }
    catch (x) { const m = msg(x); setServerErr(m); if (/ticker/i.test(m)) { setStep(0); setErrors({ ticker: m }); } } finally { setBusy(false); }
  }

  async function finish(submit: boolean) {
    for (let s = 0; s < 3; s++) { const e = validateOfferingStep(s, form, project); if (Object.keys(e).length) { setStep(s); setErrors(e); toast.error('Fix the highlighted fields first.'); return; } }
    setBusy(true); setServerErr(null);
    try {
      const oid = await save();
      if (submit) { await submitOffering(oid).unwrap(); toast.success('Submitted for review. We’ll notify you when it’s approved.'); } else toast.success('Draft saved.');
      router.push('/issuer/offerings');
    } catch (x) { setServerErr(msg(x)); } finally { setBusy(false); }
  }

  if (isLoading) return <LoadingState />;
  if (!existing && !approved.length) return <EmptyState icon={ShieldCheck} title="Get a company approved first" description="Offerings belong to an approved company. Finish your company profile and submit it for review." action={<Button asChild><Link href="/issuer/companies/new">Set up a company</Link></Button>} />;

  const m = offeringMath(form);
  return (
    <div className="space-y-5">
      <Stepper steps={STEPS} index={step} reached={reached} onGo={(i) => { setStep(i); setErrors({}); }} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card data-tour="wiz-form" className="gap-5">
          <div><CardTitle>{cur.title}</CardTitle><p className="text-body-sm text-fg-tertiary">{cur.summary}</p></div>

          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field id="o-companyId" label="Company *" error={errors.companyId}>
                <NativeSelect id="o-companyId" value={form.companyId} disabled={!!existing} onChange={(e) => set('companyId', e.target.value)}>
                  <option value="">Choose a company…</option>{(existing ? companies ?? [] : approved).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </NativeSelect></Field></div>
              <Field id="o-name" label="Offering name *" error={errors.name}><Input id="o-name" value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} placeholder="Seed round" /></Field>
              <Field id="o-ticker" label="Ticker *" error={errors.ticker} hint="2–6 capital letters"><Input id="o-ticker" value={form.ticker} maxLength={6} onChange={(e) => set('ticker', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} invalid={!!errors.ticker} placeholder="ASTRA" className="num uppercase" /></Field>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="o-totalShares" label={project ? 'Total supporter tokens *' : 'Total shares *'} error={errors.totalShares}><Input id="o-totalShares" inputMode="numeric" value={form.totalShares} onChange={(e) => set('totalShares', e.target.value.replace(/[^\d]/g, ''))} invalid={!!errors.totalShares} placeholder="100000" className="num" /></Field>
              <Field id="o-pricePerShare" label={project ? 'Price per token *' : 'Price per share *'} error={errors.pricePerShare}><UnitInput id="o-pricePerShare" unit="DUSD" value={form.pricePerShare} onChange={(e) => set('pricePerShare', e.target.value)} invalid={!!errors.pricePerShare} placeholder="25.00" /></Field>
              {project ? <p className="rounded-md border border-border bg-surface-raised p-3 text-body-sm text-fg-tertiary">Supporter tokens are not equity. They give no ownership of the project, so there is no percentage to state.</p> : <Field id="o-equityPct" label="Equity offered *" error={errors.equityPct} hint="Share of the company these shares represent."><UnitInput id="o-equityPct" unit="%" value={form.equityPct} onChange={(e) => set('equityPct', e.target.value)} invalid={!!errors.equityPct} placeholder="10" /></Field>}
              <div className="rounded-md border border-border bg-surface-raised p-3 text-body-sm"><p className="text-label text-fg-muted">You could raise up to</p><p className="num text-heading-s font-semibold">{m ? dusd(m.target, 0) : '—'}</p>{!project && m?.impliedValuation && <p className="text-label text-fg-muted">Implied valuation {dusd(m.impliedValuation, 0)}</p>}</div>
              <Field id="o-minimumSubscription" label="Minimum per investor (shares)" error={errors.minimumSubscription} hint="Optional. Defaults to 1."><Input id="o-minimumSubscription" inputMode="numeric" value={form.minimumSubscription} onChange={(e) => set('minimumSubscription', e.target.value.replace(/[^\d]/g, ''))} invalid={!!errors.minimumSubscription} className="num" /></Field>
              <Field id="o-maximumSubscription" label="Maximum per investor (shares)" error={errors.maximumSubscription} hint="Optional. Defaults to all shares."><Input id="o-maximumSubscription" inputMode="numeric" value={form.maximumSubscription} onChange={(e) => set('maximumSubscription', e.target.value.replace(/[^\d]/g, ''))} invalid={!!errors.maximumSubscription} className="num" /></Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2"><span className="text-label text-fg-muted">Run for</span>{[30, 60, 90, 180].map((d) => <Button key={d} type="button" size="sm" variant={form.startDate && form.endDate === addDays(form.startDate, d) ? 'primary' : 'secondary'} onClick={() => set('endDate', addDays(form.startDate, d))}>{d} days</Button>)}</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="o-startDate" label="Opens *" error={errors.startDate}><Input id="o-startDate" type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} invalid={!!errors.startDate} /></Field>
                <Field id="o-endDate" label="Closes *" error={errors.endDate}><Input id="o-endDate" type="date" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} invalid={!!errors.endDate} /></Field>
              </div>
              <Field id="o-eligibilityNotes" label="Who can invest (optional)" hint="Shown to investors, e.g. “Open to verified individuals and entities.”"><textarea id="o-eligibilityNotes" maxLength={500} value={form.eligibilityNotes} onChange={(e) => set('eligibilityNotes', e.target.value)} className="min-h-20 w-full rounded-md border border-border bg-surface-deep px-3 py-2 text-body-sm text-fg focus-visible:border-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand" /></Field>
            </div>
          )}

          {last && (
            <div className="space-y-4">
              <dl className="grid gap-x-6 gap-y-2 text-body-sm sm:grid-cols-2">
                {([['Company', company ?? '—'], ['Offering', `${form.ticker} · ${form.name}`], ['Shares', m ? shares(m.shares) : '—'], ['Price', m ? dusd(m.price) : '—'], ['Raise up to', m ? dusd(m.target, 0) : '—'], ...(project ? [] : [['Equity offered', m?.bps ? `${m.bps / 100}%` : '—'] as [string, string]]),
                  ['Per investor', `${form.minimumSubscription || '1'} – ${form.maximumSubscription || 'all'} shares`], ['Window', `${date(form.startDate)} → ${date(form.endDate)}`]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-border py-1.5"><dt className="text-fg-muted">{k}</dt><dd className="num text-right font-medium">{v}</dd></div>)}
              </dl>
              <ol className="space-y-2 rounded-md bg-surface-raised p-3 text-body-sm">
                <li className="flex gap-2"><FileCheck2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> An admin reviews your terms.</li>
                <li className="flex gap-2"><Rocket className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> After approval, Testnet contracts are deployed and verified.</li>
                <li className="flex gap-2"><CalendarClock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> The offering opens and investors can subscribe.</li>
              </ol>
              <Badge tone="warning">Terms are locked once submitted</Badge>
            </div>
          )}

          {serverErr && <p role="alert" className="text-body-sm text-danger-fg">{serverErr}</p>}
          <WizardNav index={step} last={last} busy={busy} canBack={step > 0} onBack={() => { setStep(step - 1); setErrors({}); }} onNext={() => (last ? void finish(true) : void next())}
            nextLabel={last ? 'Submit for review' : 'Continue'} onTour={() => void tour()}
            extra={last ? <Button type="button" variant="secondary" disabled={busy} onClick={() => void finish(false)}>Save draft</Button> : <Button type="button" variant="ghost" asChild><Link href="/issuer/offerings">Cancel</Link></Button>} />
        </Card>
        <div className="space-y-4"><CoachPanel step={cur} index={step} total={STEPS.length} /><Summary f={form} company={company} project={project} /></div>
      </div>
    </div>
  );
}
