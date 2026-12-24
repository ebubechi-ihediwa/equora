'use client';
import { Activity, AlertTriangle, CheckCircle2, ClipboardCheck, HelpCircle, Rocket, Users } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/shared/states';
import { dusd } from '../market/format';
import { useAdminDashboardQuery, useAdminSystemQuery } from './admin-api';
import { useAdminTour, type TourStep } from './tour';
import { ago, humanAction } from './util';

const STEPS: TourStep[] = [
  { element: '[data-tour="adm-queue"]', title: 'Your review queue', description: 'Everything waiting on you, with counts. Companies and offerings need a decision; investors need an eligibility call.', side: 'bottom' },
  { element: '[data-tour="adm-oldest"]', title: 'Longest waiting first', description: 'These have been waiting the longest. Click one to jump straight to its review.', side: 'right' },
  { element: '[data-tour="adm-platform"]', title: 'Platform pulse', description: 'Users, live offerings, money raised and secondary-market activity at a glance.', side: 'top' },
  { element: '[data-tour="adm-activity"]', title: 'Audit trail', description: 'Every admin and issuer action is recorded. This is the latest; the Audit log page has search.', side: 'left' },
  { element: 'aside a[href="/admin/reviews"]', title: 'Reviews', description: 'Open full company and offering details here, approve, or reject with a reason the issuer will see.', side: 'right' },
  { element: 'aside a[href="/admin/offerings"]', title: 'Offerings', description: 'Contract deployment is automatic after approval. Retry, pause or resume offerings here.', side: 'right' },
  { element: 'aside a[href="/admin/system"]', title: 'System status', description: 'Check the Stellar connection and the platform signer before anything else if something looks off.', side: 'right' },
];

function Kpi({ label, value, hint, tone, loading }: { label: string; value: string; hint?: string; tone?: 'warn'; loading: boolean }) {
  return <Card className={`gap-1 ${tone === 'warn' ? 'border-warning/40' : ''}`}><span className="text-label text-fg-muted">{label}</span>{loading ? <Skeleton className="h-7 w-20" /> : <span className="num text-heading-s font-semibold">{value}</span>}{hint && <span className="text-label text-fg-tertiary">{hint}</span>}</Card>;
}

const HREF = { COMPANY: '/admin/reviews?tab=companies', OFFERING: '/admin/reviews?tab=offerings', ELIGIBILITY: '/admin/reviews?tab=investors' } as const;

export function AdminDashboard() {
  const { data, isLoading, error, refetch } = useAdminDashboardQuery(undefined, { pollingInterval: 15000, skipPollingIfUnfocused: true });
  const { data: sys } = useAdminSystemQuery();
  const tour = useAdminTour('admin-overview', STEPS, true);
  if (error) return <ErrorState onRetry={refetch} />;
  const q = data?.queue; const p = data?.platform; const total = q ? q.companies + q.offerings + q.eligibility : 0;
  const problems = [
    sys && !sys.rpc.ok ? 'The Stellar RPC is not responding.' : null, sys && sys.signer.exists === false ? 'The platform signer account does not exist on the network.' : null,
    sys && !sys.autoDeploy ? 'Automatic contract deployment is off. Approved offerings need contract IDs pasted by hand.' : null,
    p?.deployFailures7d ? `${p.deployFailures7d} contract deployment failure${p.deployFailures7d === 1 ? '' : 's'} in the last 7 days.` : null,
    p?.failedTrades24h ? `${p.failedTrades24h} trade${p.failedTrades24h === 1 ? '' : 's'} failed to settle in the last 24h.` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-5">
      <div className="flex justify-end"><Button variant="secondary" size="sm" onClick={() => void tour()}><HelpCircle aria-hidden /> Take a tour</Button></div>
      <div data-tour="adm-queue" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/admin/reviews?tab=companies"><Kpi loading={isLoading} label="Companies to review" value={String(q?.companies ?? 0)} tone={q?.companies ? 'warn' : undefined} hint="Submitted profiles" /></Link>
        <Link href="/admin/reviews?tab=offerings"><Kpi loading={isLoading} label="Offerings to review" value={String(q?.offerings ?? 0)} tone={q?.offerings ? 'warn' : undefined} hint={q?.awaitingDeploy ? `${q.awaitingDeploy} deploying or awaiting contracts` : 'Submitted terms'} /></Link>
        <Link href="/admin/reviews?tab=investors"><Kpi loading={isLoading} label="Investor requests" value={String(q?.eligibility ?? 0)} tone={q?.eligibility ? 'warn' : undefined} hint="Eligibility pending" /></Link>
        <Kpi loading={isLoading} label="Open offerings" value={String(p?.openOfferings ?? 0)} hint="Accepting subscriptions" />
      </div>

      {problems.length > 0 && (
        <Card className="gap-2 border-warning/30 bg-warning/5"><CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4 text-warning" aria-hidden /> Needs attention</CardTitle>
          <ul className="list-disc space-y-1 pl-5 text-body-sm">{problems.map((m) => <li key={m}>{m}</li>)}</ul>
          <Button asChild size="sm" variant="secondary" className="self-start"><Link href="/admin/system">Open system status</Link></Button></Card>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card data-tour="adm-oldest">
            <div className="flex items-center justify-between"><CardTitle><ClipboardCheck className="mr-2 inline size-4 text-brand" aria-hidden />Waiting longest</CardTitle><span className="text-label text-fg-muted">{total} in queue</span></div>
            {isLoading ? <Skeleton className="h-24 w-full" /> : q?.oldest.length ? (
              <ul className="divide-y divide-border">{q.oldest.map((i) => (
                <li key={`${i.kind}${i.id}`}><Link href={HREF[i.kind]} className="flex items-center justify-between gap-3 py-2.5 text-body-sm hover:text-brand"><span><span className="mr-2 rounded bg-surface-raised px-1.5 py-0.5 text-label text-fg-muted">{i.kind === 'ELIGIBILITY' ? 'Investor' : i.kind === 'COMPANY' ? 'Company' : 'Offering'}</span>{i.label}</span><span className="shrink-0 text-label text-fg-muted">{ago(i.since)}</span></Link></li>))}</ul>
            ) : <p className="flex items-center gap-2 text-body-sm text-fg-tertiary"><CheckCircle2 className="size-4 text-success" aria-hidden /> All caught up. New submissions appear here.</p>}
          </Card>
          <div data-tour="adm-platform" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Kpi loading={isLoading} label="Users" value={String(p?.users ?? 0)} hint={`${p?.byRole.INVESTOR ?? 0} investors · ${p?.byRole.ISSUER ?? 0} issuers${p?.suspended ? ` · ${p.suspended} suspended` : ''}`} />
            <Kpi loading={isLoading} label="Raised (primary)" value={p ? dusd(p.raised, 0) : ''} hint={`${p?.subscriptionsConfirmed ?? 0} confirmed subscriptions`} />
            <Kpi loading={isLoading} label="Secondary volume (24h)" value={p ? dusd(p.volume24h, 0) : ''} hint={`${p?.trades24h ?? 0} settled trades`} />
          </div>
        </div>
        <Card data-tour="adm-activity">
          <div className="flex items-center justify-between"><CardTitle><Activity className="mr-2 inline size-4 text-brand" aria-hidden />Recent activity</CardTitle><Button asChild size="sm" variant="ghost"><Link href="/admin/audit">Audit log</Link></Button></div>
          {isLoading ? <Skeleton className="h-32 w-full" /> : (
            <ul className="space-y-2.5">{data?.activity.map((a) => <li key={a.id} className="flex items-start justify-between gap-3 text-body-sm"><span><b className="font-medium">{a.actor}</b> <span className="text-fg-tertiary">{humanAction(a.action).toLowerCase()}</span></span><span className="shrink-0 text-label text-fg-muted">{ago(a.at)}</span></li>)}</ul>)}
          <div className="flex gap-2 border-t border-border pt-3"><Button asChild size="sm" variant="secondary"><Link href="/admin/users"><Users aria-hidden /> Users</Link></Button><Button asChild size="sm" variant="secondary"><Link href="/admin/offerings"><Rocket aria-hidden /> Offerings</Link></Button></div>
        </Card>
      </div>
    </div>
  );
}
