'use client';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { useCreateCompanyMutation, useSubmitCompanyMutation, type CompanyDetail } from '../market/market-api';
import { dusdExact } from '../market/format';
import { useUpdateCompanyMutation } from './issuer-api';
import { companyPayload, companyReadiness, emptyCompany, isProject, PROJECT_CATEGORIES, SECTORS, STAGES, validateCompanyStep, type CompanyForm, type Errors, type Row3 } from './forms';
import { CoachPanel, NativeSelect, Stepper, useWizardTour, WizardNav, type WizardStep } from './wizard';

const COMPANY_STEPS: WizardStep[] = [
  { id: 'basics', title: 'Basics', summary: 'Who you are, in a few fields.', coach: ['Use your legal or trading name: investors search by it.', 'Pick the funding stage that matches where you are today, not where you want to be.', 'A website helps reviewers verify you faster.'] },
  { id: 'story', title: 'Your story', summary: 'What the company does and why it matters.', coach: ['Lead with the problem you solve, then who pays you.', 'Aim for 80+ characters; two or three plain sentences work best.', 'Logos must be a public https link (a square image looks best).'] },
  { id: 'proof', title: 'Team & traction', summary: 'The proof that makes investors trust you. All optional, all valuable.', coach: ['Add the founders and key leads: people invest in people.', 'Metrics can be anything real: revenue, customers, growth.', 'Milestones show momentum. List what you shipped and when.', 'Valuation is optional; leave it blank if you prefer not to disclose.'] },
  { id: 'review', title: 'Review', summary: 'Check everything, then save or send it for review.', coach: ['Saving keeps a private draft: you can finish later.', 'Submitting sends it to an admin. You are notified when it is approved.', 'Once approved you can create an equity offering.'] },
];

const PROJECT_STEPS: WizardStep[] = [
  { id: 'basics', title: 'Basics', summary: 'What you are listing, in a few fields.', coach: ['Use the name people know the project by: supporters search by it.', 'Choose the category that fits best, or type your own.', 'A website helps reviewers verify you faster.'] },
  { id: 'story', title: 'Your project', summary: 'What the project does, where the work lives, and what a token means.', coach: ['Lead with the problem the project solves and who uses it.', 'A public repository lets supporters and reviewers see the work.', 'Be plain about what a supporter token is. It must not promise ownership, income or returns.'] },
  { id: 'proof', title: 'Maintainers & progress', summary: 'The people behind the project, what you have shipped, and where the money goes.', coach: ['Add the maintainers: people back people.', 'Metrics can be anything real: stars, downloads, users.', 'Milestones show momentum. List what you shipped and when.', 'The payout account receives every subscription. Check it carefully: it cannot be changed after review.'] },
  { id: 'review', title: 'Review', summary: 'Check everything, then save or send it for review.', coach: ['Saving keeps a private draft: you can finish later.', 'Submitting sends it to an admin, who checks the repository and payout account. You are notified when it is approved.', 'Once approved you can create a supporter offering.'] },
];

const textarea = 'min-h-24 w-full rounded-md border border-border bg-surface-deep px-3 py-2 text-body-sm text-fg placeholder:text-fg-muted transition-colors hover:border-fg-disabled focus-visible:border-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand aria-[invalid=true]:border-danger';
const msg = (e: unknown) => (e as { data?: { message?: string }; message?: string })?.data?.message ?? (e as { message?: string })?.message ?? 'Something went wrong.';

export function formFromCompany(c: CompanyDetail): CompanyForm {
  const p = c.profile;
  const rows = <T,>(xs: T[] | undefined, f: (x: T) => Row3): Row3[] => (xs?.length ? xs.map(f) : [{ a: '', b: '', c: '' }]);
  return {
    ...emptyCompany(), name: c.name, sector: c.sector, stage: c.stage, assetClass: (c.assetClass as CompanyForm['assetClass']) ?? 'EQUITY', foundedYear: c.foundedYear ? String(c.foundedYear) : '',
    website: c.website ?? '', ecosystem: c.ecosystem ?? '', description: c.description, tagline: p?.tagline ?? '', headquarters: p?.headquarters ?? '', logoUrl: c.logoUrl ?? '',
    valuation: c.valuation ? dusdExact(c.valuation) : '', repoUrl: p?.repoUrl ?? '', license: p?.license ?? '', tokenPromise: p?.tokenPromise ?? '', payoutAddress: c.payoutAddress ?? '',
    founders: rows(p?.founders, (x) => ({ a: x.name, b: x.role, c: x.bio })), metrics: rows(p?.metrics, (x) => ({ a: x.label, b: x.value, c: x.hint ?? '' })),
    milestones: rows(p?.milestones, (x) => ({ a: x.date, b: x.title, c: x.detail })),
  };
}

function RowsEditor({ title, hint, rows, labels, errors, prefix, onChange, max }: {
  title: string; hint: string; rows: Row3[]; labels: [string, string, string]; errors: Errors; prefix: string; max: number; onChange: (r: Row3[]) => void;
}) {
  const set = (i: number, k: keyof Row3, v: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <fieldset className="space-y-3">
      <legend className="text-body-sm font-medium">{title}</legend><p className="text-label text-fg-muted">{hint}</p>
      {rows.map((r, i) => (
        <div key={i} className="space-y-2 rounded-md border border-border p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input aria-label={`${title} ${i + 1}: ${labels[0]}`} placeholder={labels[0]} value={r.a} onChange={(e) => set(i, 'a', e.target.value)} invalid={!!errors[`${prefix}.${i}`] && !r.a} />
            <Input aria-label={`${title} ${i + 1}: ${labels[1]}`} placeholder={labels[1]} value={r.b} onChange={(e) => set(i, 'b', e.target.value)} invalid={!!errors[`${prefix}.${i}`] && !r.b} />
          </div>
          <div className="flex gap-2">
            <Input aria-label={`${title} ${i + 1}: ${labels[2]}`} placeholder={labels[2]} value={r.c} onChange={(e) => set(i, 'c', e.target.value)} />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${title.toLowerCase()} ${i + 1}`} onClick={() => onChange(rows.length > 1 ? rows.filter((_, j) => j !== i) : [{ a: '', b: '', c: '' }])}><Trash2 aria-hidden /></Button>
          </div>
          {errors[`${prefix}.${i}`] && <p role="alert" className="text-label text-danger">{errors[`${prefix}.${i}`]}</p>}
        </div>
      ))}
      {rows.length < max && <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...rows, { a: '', b: '', c: '' }])}><Plus aria-hidden /> Add another</Button>}
    </fieldset>
  );
}

function Preview({ f }: { f: CompanyForm }) {
  const founders = f.founders.filter((r) => r.a.trim()); const metrics = f.metrics.filter((r) => r.a.trim() && r.b.trim());
  return (
    <Card data-tour="wiz-preview" className="gap-3">
      <span className="text-label text-fg-muted">How investors will see you</span>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {f.logoUrl.startsWith('https://') ? <img src={f.logoUrl} alt="" className="size-10 rounded-md bg-surface-raised object-cover" /> : <div className="grid size-10 place-items-center rounded-md bg-brand-tile font-semibold text-brand">{(f.name || '?').slice(0, 1).toUpperCase()}</div>}
        <div className="min-w-0"><CardTitle className="truncate">{f.name || (isProject(f) ? 'Your project' : 'Your company')}</CardTitle><p className="truncate text-label text-fg-muted">{(isProject(f) ? [f.sector, 'Supporter tokens'] : [f.sector, f.stage]).filter(Boolean).join(' · ') || 'Sector · Stage'}</p></div>
      </div>
      {f.tagline && <p className="text-body-sm font-medium">{f.tagline}</p>}
      <p className="line-clamp-4 text-body-sm text-fg-tertiary">{f.description || 'Your description will appear here.'}</p>
      {metrics.length > 0 && <div className="grid grid-cols-2 gap-2">{metrics.slice(0, 4).map((m) => <div key={m.a} className="rounded-md bg-surface-raised p-2"><p className="text-label text-fg-muted">{m.a}</p><p className="num text-body-sm font-semibold">{m.b}</p></div>)}</div>}
      {founders.length > 0 && <p className="text-label text-fg-muted">Team: {founders.map((r) => r.a).join(', ')}</p>}
    </Card>
  );
}

/** Create or edit a company in four guided steps. Progress is saved to a private draft as the user moves on. */
export function CompanyWizard({ existing }: { existing?: CompanyDetail }) {
  const router = useRouter();
  const [form, setForm] = useState<CompanyForm>(() => (existing ? formFromCompany(existing) : emptyCompany()));
  const [id, setId] = useState<string | null>(existing?.id ?? null);
  const project = isProject(form);
  const STEPS = project ? PROJECT_STEPS : COMPANY_STEPS;
  const [step, setStep] = useState(0); const [reached, setReached] = useState(existing ? STEPS.length - 1 : 0);
  const [errors, setErrors] = useState<Errors>({}); const [busy, setBusy] = useState(false); const [serverErr, setServerErr] = useState<string | null>(null);
  const [createCompany] = useCreateCompanyMutation(); const [updateCompany] = useUpdateCompanyMutation(); const [submitCompany] = useSubmitCompanyMutation();
  const tour = useWizardTour('company-wizard', !existing);
  const set = <K extends keyof CompanyForm>(k: K, v: CompanyForm[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => { if (!e[k]) return e; const { [k]: _, ...rest } = e; return rest; }); };
  const err = (k: string) => errors[k];
  const last = step === STEPS.length - 1;

  /** Persists the draft (create on first save, patch afterwards). Returns the company id. */
  async function save(): Promise<string> {
    const body = companyPayload(form);
    if (id) { await updateCompany({ id, body }).unwrap(); return id; }
    const c = await createCompany(body).unwrap(); setId(c.id); return c.id;
  }

  async function next() {
    const e = validateCompanyStep(step, form); setErrors(e); setServerErr(null);
    if (Object.keys(e).length) { document.getElementById(`c-${Object.keys(e)[0]}`)?.focus(); return; }
    if (last) return;
    setBusy(true);
    try { if (step >= 1 || form.description.trim().length >= 20) await save(); setStep(step + 1); setReached((r) => Math.max(r, step + 1)); }
    catch (x) { setServerErr(msg(x)); } finally { setBusy(false); }
  }

  async function finish(submit: boolean) {
    for (let s = 0; s < 3; s++) { const e = validateCompanyStep(s, form); if (Object.keys(e).length) { setStep(s); setErrors(e); toast.error('Fix the highlighted fields first.'); return; } }
    setBusy(true); setServerErr(null);
    try {
      const cid = await save();
      if (submit) { await submitCompany(cid).unwrap(); toast.success('Submitted for review. We’ll notify you when it’s approved.'); } else toast.success('Draft saved.');
      router.push('/issuer/companies');
    } catch (x) { setServerErr(msg(x)); } finally { setBusy(false); }
  }

  const ready = companyReadiness(form);
  return (
    <div className="space-y-5">
      <Stepper steps={STEPS} index={step} reached={reached} onGo={(i) => { setStep(i); setErrors({}); }} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card data-tour="wiz-form" className="gap-5">
          <div><CardTitle>{STEPS[step]!.title}</CardTitle><p className="text-body-sm text-fg-tertiary">{STEPS[step]!.summary}</p></div>

          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field id="c-assetClass" label="What are you listing?" hint={project ? 'Supporters back your project with tokens. Tokens are not equity and give no ownership or financial return.' : 'Most companies issue equity.'}><NativeSelect id="c-assetClass" value={form.assetClass} disabled={!!existing} onChange={(e) => set('assetClass', e.target.value as CompanyForm['assetClass'])}><option value="EQUITY">A company (equity)</option><option value="PROJECT">An open source or community project (supporter tokens)</option><option value="COMMODITY">A commodity</option></NativeSelect></Field></div>
              <div className="sm:col-span-2"><Field id="c-name" label={project ? 'Project name *' : 'Company name *'} error={err('name')}><Input id="c-name" value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!err('name')} autoFocus placeholder={project ? 'Stellar Toolkit' : 'Astra Robotics'} /></Field></div>
              <Field id="c-sector" label={project ? 'Category *' : 'Sector *'} error={err('sector')} hint="Pick one or type your own."><Input id="c-sector" list="sectors" value={form.sector} onChange={(e) => set('sector', e.target.value)} invalid={!!err('sector')} /><datalist id="sectors">{(project ? PROJECT_CATEGORIES : SECTORS).map((s) => <option key={s} value={s} />)}</datalist></Field>
              {!project && <Field id="c-stage" label="Stage *" error={err('stage')}><NativeSelect id="c-stage" value={form.stage} onChange={(e) => set('stage', e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</NativeSelect></Field>}
              <Field id="c-foundedYear" label="Founded" error={err('foundedYear')}><Input id="c-foundedYear" inputMode="numeric" placeholder="2022" value={form.foundedYear} onChange={(e) => set('foundedYear', e.target.value)} invalid={!!err('foundedYear')} /></Field>
              <div className="sm:col-span-2"><Field id="c-website" label="Website" error={err('website')}><Input id="c-website" placeholder={project ? 'https://your-project.example' : 'https://astra.example'} value={form.website} onChange={(e) => set('website', e.target.value)} invalid={!!err('website')} /></Field></div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <Field id="c-tagline" label="One-line pitch" hint="Shown under your name. Max 140 characters." error={err('tagline')}><Input id="c-tagline" value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder={project ? 'Typed building blocks for Stellar developers' : 'Warehouse robots that pay for themselves in a year'} /></Field>
              {project && <div className="grid gap-4 sm:grid-cols-2">
                <Field id="c-repoUrl" label="Public repository *" error={err('repoUrl')} hint="Where supporters can see the work."><Input id="c-repoUrl" value={form.repoUrl} onChange={(e) => set('repoUrl', e.target.value)} invalid={!!err('repoUrl')} placeholder="https://github.com/you/project" /></Field>
                <Field id="c-license" label="Licence" hint="e.g. MIT or Apache-2.0."><Input id="c-license" value={form.license} onChange={(e) => set('license', e.target.value)} placeholder="MIT" /></Field>
              </div>}
              <Field id="c-description" label="Description *" error={err('description')} hint={`${form.description.trim().length} characters. Aim for 80 or more.`}><textarea id="c-description" className={textarea} value={form.description} onChange={(e) => set('description', e.target.value)} aria-invalid={!!err('description')} placeholder={project ? 'What the project does, who uses it, and why it matters.' : 'What you build, who it is for, and how you make money.'} /></Field>
              {project && <Field id="c-tokenPromise" label="What a supporter token is, and is not *" error={err('tokenPromise')} hint="Be plain and honest. Supporters read this before they back you."><textarea id="c-tokenPromise" className={textarea} value={form.tokenPromise} onChange={(e) => set('tokenPromise', e.target.value)} aria-invalid={!!err('tokenPromise')} placeholder="A supporter token shows you backed this project. It is not equity, gives no ownership, vote or income, and may never be worth anything." /></Field>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="c-headquarters" label={project ? 'Based in' : 'Headquarters'}><Input id="c-headquarters" value={form.headquarters} onChange={(e) => set('headquarters', e.target.value)} placeholder={project ? 'Where the maintainers are based' : 'Lagos, Nigeria'} /></Field>
                <Field id="c-logoUrl" label="Logo link" error={err('logoUrl')} hint="Public https image URL."><Input id="c-logoUrl" value={form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} invalid={!!err('logoUrl')} placeholder="https://…/logo.png" /></Field>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <RowsEditor title={project ? 'Maintainers' : 'Team'} hint={project ? 'The people who build and look after the project.' : 'Founders and key people.'} rows={form.founders} labels={['Name', 'Role', 'One-line bio']} errors={errors} prefix="founders" max={8} onChange={(r) => set('founders', r)} />
              <RowsEditor title="Key metrics" hint={project ? 'Real numbers beat adjectives, e.g. Stars · 1,240.' : 'Real numbers beat adjectives, e.g. ARR · $1.2M.'} rows={form.metrics} labels={['Label', 'Value', 'Note (optional)']} errors={errors} prefix="metrics" max={8} onChange={(r) => set('metrics', r)} />
              <RowsEditor title="Milestones" hint={project ? 'Releases and goals, with dates.' : 'What you shipped and when.'} rows={form.milestones} labels={['When (e.g. 2025-03)', 'Title', 'Detail']} errors={errors} prefix="milestones" max={12} onChange={(r) => set('milestones', r)} />
              {project ? <Field id="c-payoutAddress" label="Payout account *" error={err('payoutAddress')} hint="The Stellar account (starts with G) that receives the money supporters pay. Check it carefully: it cannot be changed after review."><Input id="c-payoutAddress" value={form.payoutAddress} onChange={(e) => set('payoutAddress', e.target.value.trim())} invalid={!!err('payoutAddress')} placeholder="G…" className="num" /></Field> : <Field id="c-valuation" label="Valuation (DUSD, optional)" error={err('valuation')} hint="Leave blank to keep it undisclosed."><Input id="c-valuation" inputMode="decimal" value={form.valuation} onChange={(e) => set('valuation', e.target.value)} invalid={!!err('valuation')} placeholder="2500000" /></Field>}
            </div>
          )}

          {last && (
            <div className="space-y-4">
              <ul className="grid gap-2 sm:grid-cols-2">{ready.map((i) => <li key={i.key} className="flex items-center gap-2 text-body-sm">{i.done ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <Circle className="size-4 text-fg-disabled" aria-hidden />}<span className={i.done ? '' : 'text-fg-muted'}>{i.label}</span></li>)}</ul>
              {ready.some((i) => !i.done) && <p className="text-body-sm text-fg-tertiary">Missing items are optional, but complete profiles are approved faster and attract more supporters. Use <b>Back</b> to add them.</p>}
              <div className="flex flex-wrap items-center gap-2"><Badge tone="warning">Private draft</Badge><span className="text-label text-fg-muted">Nothing is public until an admin approves it.</span></div>
            </div>
          )}

          {serverErr && <p role="alert" className="text-body-sm text-danger-fg">{serverErr}</p>}
          <WizardNav index={step} last={last} busy={busy} canBack={step > 0} onBack={() => { setStep(step - 1); setErrors({}); }} onNext={() => (last ? void finish(true) : void next())}
            nextLabel={last ? 'Submit for review' : 'Continue'} onTour={() => void tour()}
            extra={last ? <Button type="button" variant="secondary" disabled={busy} onClick={() => void finish(false)}>Save draft</Button> : <Button type="button" variant="ghost" asChild><Link href="/issuer/companies">Cancel</Link></Button>} />
        </Card>
        <div className="space-y-4">
          <CoachPanel step={STEPS[step]!} index={step} total={STEPS.length} />
          <Preview f={form} />
        </div>
      </div>
    </div>
  );
}
