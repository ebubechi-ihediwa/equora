import type { CompanyProfile } from '@equora/shared';
import { cn } from '@/lib/utils';

const h2 = 'text-[20px] font-semibold leading-[1.5] text-fg';
const SECTION = 'scroll-mt-32 border-t border-border py-12';
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const compact = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0)}M` : `$${(n / 1_000).toFixed(0)}K`);
const month = (s: string) => new Date(`${s}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const BAR_TONES = ['bg-brand', 'bg-brand/70', 'bg-brand/45', 'bg-brand/25'];

/** Which profile sections exist, for the sticky section bar. */
export function profileNav(p: CompanyProfile | null | undefined): [string, string][] {
  if (!p) return [];
  const nav: [string, string][] = [];
  if (p.founders?.length) nav.push(['team', 'Team']);
  if (p.rounds?.length) nav.push(['funding', 'Funding']);
  if (p.metrics?.length || p.revenue?.length) nav.push(['financials', 'Financials']);
  if (p.milestones?.length) nav.push(['milestones', 'Milestones']);
  return nav;
}

function RevenueChart({ data }: { data: CompanyProfile['revenue'] }) {
  const max = Math.max(...data.map((d) => d.usdK), 1);
  return (
    <figure>
      <div className="flex h-44 items-end gap-2" role="img" aria-label={`Quarterly revenue, ${data.map((d) => `${d.period} ${usd(d.usdK * 1000)}`).join(', ')}`}>
        {data.map((d) => (
          <div key={d.period} className="flex h-full flex-1 flex-col justify-end gap-1.5" title={`${d.period}: ${usd(d.usdK * 1000)}`}>
            <span className="num text-center text-micro text-fg-muted">{compact(d.usdK * 1000)}</span>
            <div className="rounded-t-[4px] bg-brand" style={{ height: `${Math.max(4, (d.usdK / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">{data.map((d) => <span key={d.period} className="num flex-1 text-center text-micro text-fg-muted">{d.period}</span>)}</div>
      <figcaption className="mt-3 text-micro text-fg-muted">Quarterly revenue, as reported by the company.</figcaption>
    </figure>
  );
}

/** Team, funding, financials and milestones from the company's profile. Rendered only for what the profile contains. */
export function ProfileSections({ p }: { p: CompanyProfile }) {
  const raised = p.rounds?.reduce((n, r) => n + r.amountUsd, 0) ?? 0;
  return (
    <>
      {p.founders?.length > 0 && (
        <section id="team" className={SECTION}>
          <h2 className={h2}>Team</h2>
          {(p.headquarters || p.employees) && <p className="mt-2 text-body-sm text-fg-muted">{[p.headquarters, p.employees ? `${p.employees} employees` : null].filter(Boolean).join(' · ')}</p>}
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {p.founders.map((f) => (
              <li key={f.name} className="rounded-card bg-surface-card p-5 ring-1 ring-inset ring-border">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="flex size-11 items-center justify-center rounded-pill bg-brand-tile text-body font-semibold text-brand">{f.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                  <div><p className="text-body font-medium">{f.name}</p><p className="text-label text-fg-muted">{f.role}</p></div>
                </div>
                <p className="mt-3 text-body-sm text-fg-tertiary">{f.bio}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.rounds?.length > 0 && (
        <section id="funding" className={SECTION}>
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className={h2}>Funding</h2><p className="text-body-sm text-fg-muted">Total raised <span className="num font-semibold text-fg">{usd(raised)}</span></p></div>
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="overflow-x-auto rounded-card ring-1 ring-inset ring-border">
              <table className="w-full text-body-sm">
                <thead><tr className="bg-surface-card text-left text-label text-fg-muted"><th className="px-4 py-3 font-normal">Date</th><th className="px-4 py-3 font-normal">Round</th><th className="px-4 py-3 text-right font-normal">Amount</th><th className="px-4 py-3 font-normal">Lead investor</th></tr></thead>
                <tbody className="divide-y divide-border">{[...p.rounds].reverse().map((r) => <tr key={r.date + r.round}><td className="num px-4 py-3">{month(r.date)}</td><td className="px-4 py-3 font-medium">{r.round}</td><td className="num px-4 py-3 text-right">{usd(r.amountUsd)}</td><td className="px-4 py-3 text-fg-secondary">{r.lead}</td></tr>)}</tbody>
              </table>
            </div>
            {p.useOfProceeds?.length > 0 && (
              <div className="rounded-card bg-surface-card p-5 ring-1 ring-inset ring-border">
                <h3 className="text-body font-medium">Use of proceeds</h3>
                <div className="mt-4 flex h-3 overflow-hidden rounded-pill" role="img" aria-label={p.useOfProceeds.map((u) => `${u.label} ${u.pct}%`).join(', ')}>
                  {p.useOfProceeds.map((u, i) => <span key={u.label} className={BAR_TONES[i % BAR_TONES.length]} style={{ width: `${u.pct}%` }} />)}
                </div>
                <ul className="mt-4 space-y-2">{p.useOfProceeds.map((u, i) => <li key={u.label} className="flex items-center gap-2 text-body-sm"><span aria-hidden className={cn('size-2.5 rounded-pill', BAR_TONES[i % BAR_TONES.length])} /><span className="flex-1 text-fg-secondary">{u.label}</span><span className="num font-medium">{u.pct}%</span></li>)}</ul>
              </div>
            )}
          </div>
        </section>
      )}

      {(p.metrics?.length > 0 || p.revenue?.length > 0) && (
        <section id="financials" className={SECTION}>
          <h2 className={h2}>Financials</h2>
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
            {p.metrics?.length > 0 && (
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card bg-border ring-1 ring-inset ring-border">
                {p.metrics.map((m) => <div key={m.label} className="bg-surface-card p-5"><dt className="text-label text-fg-muted">{m.label}</dt><dd className="num mt-1 text-[22px] font-semibold tracking-[-0.01em]">{m.value}</dd>{m.hint && <p className="text-micro text-fg-muted">{m.hint}</p>}</div>)}
              </dl>
            )}
            {p.revenue?.length > 0 && <div className="rounded-card bg-surface-card p-5 ring-1 ring-inset ring-border"><h3 className="mb-4 text-body font-medium">Revenue</h3><RevenueChart data={p.revenue} /></div>}
          </div>
        </section>
      )}

      {p.milestones?.length > 0 && (
        <section id="milestones" className={SECTION}>
          <h2 className={h2}>Milestones</h2>
          <ol className="mt-5 space-y-0 border-l border-border pl-6">
            {p.milestones.map((m) => (
              <li key={m.date + m.title} className="relative pb-7 last:pb-0">
                <span aria-hidden className="absolute -left-[31px] top-1.5 size-2.5 rounded-pill bg-brand ring-4 ring-canvas" />
                <p className="num text-label text-fg-muted">{month(m.date)}</p>
                <p className="mt-0.5 text-body font-medium">{m.title}</p>
                <p className="text-body-sm text-fg-tertiary">{m.detail}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-micro text-fg-muted">Profile information is fictional sample data.</p>
        </section>
      )}
    </>
  );
}
