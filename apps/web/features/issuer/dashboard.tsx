'use client';
import { ArrowRight, Building2, CheckCircle2, Circle, FilePlus2, Megaphone, Users } from 'lucide-react';
import Link from 'next/link';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/shared/states';
import { dusd, shares } from '../market/format';
import { useIssuerCompaniesQuery } from '../market/market-api';
import { useIssuerDashboardQuery, type DashOffering } from './issuer-api';

export const pctOf = (a: string, b: string) => (BigInt(b) > 0n ? Number((BigInt(a) * 10_000n) / BigInt(b)) / 100 : 0);
const ago = (iso: string) => { const s = Math.max(1, Math.round((Date.now() - +new Date(iso)) / 1000)); return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`; };
const daysLeft = (iso: string) => Math.ceil((+new Date(iso) - Date.now()) / 86_400_000);

function Kpi({ label, value, hint, loading }: { label: string; value: string; hint?: string; loading: boolean }) {
  return <Card className="gap-1"><span className="text-label text-fg-muted">{label}</span>{loading ? <Skeleton className="h-7 w-28" /> : <span className="num text-heading-s font-semibold">{value}</span>}{hint && <span className="text-label text-fg-tertiary">{hint}</span>}</Card>;
}

export function OfferingProgress({ o }: { o: DashOffering }) {
  const p = pctOf(o.sold, o.totalShares); const left = daysLeft(o.endDate);
  return (
    <Link href={`/issuer/offerings/${o.id}`} className="block rounded-md border border-border p-4 transition-colors hover:border-fg-disabled">
      <div className="flex items-start justify-between gap-3"><div><p className="num font-semibold">{o.ticker}<span className="ml-2 font-normal text-fg-muted">{o.companyName}</span></p><p className="text-label text-fg-muted">{shares(o.sold)} of {shares(o.totalShares)} shares sold</p></div><StatusBadge status={o.status} /></div>
      <Progress value={p} label={`${o.ticker} ${p}% subscribed`} className="my-3" />
      <div className="flex flex-wrap justify-between gap-2 text-label text-fg-muted"><span className="num">{dusd(o.raised, 0)} raised · {p}%</span><span>{o.investors} investor{o.investors === 1 ? '' : 's'}{['OPEN', 'FULLY_SUBSCRIBED'].includes(o.status) && left > 0 ? ` · ${left}d left` : ''}</span></div>
    </Link>
  );
}

/** "Get live" journey derived from real state, so the issuer always knows the next step. */
function Journey({ companies, offerings }: { companies: { status: string }[]; offerings: { status: string }[] }) {
  const items = [
    { label: 'Create your company profile', done: companies.length > 0, href: '/issuer/companies/new' },
    { label: 'Company approved by an admin', done: companies.some((c) => c.status === 'APPROVED'), href: '/issuer/companies' },
    { label: 'Create an offering', done: offerings.length > 0, href: '/issuer/offerings/new' },
    { label: 'Offering approved', done: offerings.some((o) => ['APPROVED', 'OPEN', 'FULLY_SUBSCRIBED', 'CLOSED'].includes(o.status)), href: '/issuer/offerings' },
    { label: 'Offering open to investors', done: offerings.some((o) => ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED'].includes(o.status)), href: '/issuer/offerings' },
  ];
  const next = items.findIndex((i) => !i.done);
  if (next === -1) return null;
  return (
    <Card>
      <div className="flex items-center justify-between"><CardTitle>Get your company live</CardTitle><span className="text-label text-fg-muted">{items.filter((i) => i.done).length} of {items.length}</span></div>
      <ol className="space-y-2">{items.map((i, n) => (
        <li key={i.label} className="flex items-center gap-2 text-body-sm">
          {i.done ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <Circle className={`size-4 ${n === next ? 'text-brand' : 'text-fg-disabled'}`} aria-hidden />}
          <span className={i.done ? 'text-fg-muted line-through' : n === next ? 'font-medium' : 'text-fg-tertiary'}>{i.label}</span>
          {n === next && <Button asChild size="sm" variant="secondary" className="ml-auto"><Link href={i.href}>Go <ArrowRight aria-hidden /></Link></Button>}
        </li>
      ))}</ol>
    </Card>
  );
}

export function IssuerDashboard() {
  const { data, isLoading, error, refetch } = useIssuerDashboardQuery();
  const { data: companies } = useIssuerCompaniesQuery();
  if (error) return <ErrorState onRetry={refetch} />;
  const t = data?.totals;
  const live = data?.offerings.filter((o) => ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'].includes(o.status)) ?? [];
  const pending = (data?.offerings.filter((o) => o.pendingSubscriptions > 0).reduce((a, o) => a + o.pendingSubscriptions, 0)) ?? 0;
  const inReview = (companies?.filter((c) => c.status === 'PENDING_REVIEW').length ?? 0) + (data?.offerings.filter((o) => o.status === 'PENDING_REVIEW').length ?? 0);
  const needsFix = [...(companies?.filter((c) => c.status === 'REJECTED').map((c) => c.name) ?? []), ...(data?.offerings.filter((o) => o.status === 'REJECTED').map((o) => o.ticker) ?? [])];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi loading={isLoading} label="Total raised" value={t ? dusd(t.raised, 0) : ''} hint="From confirmed subscriptions" />
        <Kpi loading={isLoading} label="Investors" value={String(t?.investors ?? 0)} hint="Confirmed subscribers" />
        <Kpi loading={isLoading} label="Shareholders" value={String(t?.holders ?? 0)} hint="Wallets holding your shares" />
        <Kpi loading={isLoading} label="Secondary volume (24h)" value={t ? dusd(t.volume24h, 0) : ''} hint="Trades on Equora markets" />
      </div>

      {(needsFix.length > 0 || pending > 0 || inReview > 0) && (
        <Card className="gap-2 border-warning/30 bg-warning/5">
          <CardTitle>Needs your attention</CardTitle>
          <ul className="space-y-1 text-body-sm">
            {needsFix.length > 0 && <li>Changes requested on <b>{needsFix.join(', ')}</b>. <Link className="underline" href="/issuer/companies">Review the reviewer’s note</Link>.</li>}
            {pending > 0 && <li>{pending} subscription{pending === 1 ? '' : 's'} waiting for the investor to sign or the chain to confirm.</li>}
            {inReview > 0 && <li>{inReview} item{inReview === 1 ? ' is' : 's are'} in admin review. You’ll be notified.</li>}
          </ul>
        </Card>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card>
            <div className="flex items-center justify-between"><CardTitle>Your offerings</CardTitle><Button asChild size="sm" variant="secondary"><Link href="/issuer/offerings">View all</Link></Button></div>
            {isLoading ? <div className="space-y-3"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>
              : data && data.offerings.length ? <div className="space-y-3">{data.offerings.slice(0, 4).map((o) => <OfferingProgress key={o.id} o={o} />)}</div>
              : <p className="text-body-sm text-fg-tertiary">No offerings yet. Once your company is approved you can create one.</p>}
          </Card>
          {live.some((o) => o.market.lastPrice) && (
            <Card>
              <CardTitle>Secondary market</CardTitle>
              <div className="divide-y divide-border">{live.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-body-sm">
                  <Link href={`/issuer/offerings/${o.id}`} className="num font-medium hover:underline">{o.ticker}</Link>
                  <span className="num text-fg-tertiary">last {o.market.lastPrice ? dusd(o.market.lastPrice) : '—'}</span>
                  <span className="num text-fg-tertiary">bid {o.market.bestBid ? dusd(o.market.bestBid) : '—'} / ask {o.market.bestAsk ? dusd(o.market.bestAsk) : '—'}</span>
                  <span className="text-label text-fg-muted">{o.market.trades24h} trades 24h</span>
                </div>))}</div>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          {companies && data && <Journey companies={companies} offerings={data.offerings} />}
          <Card>
            <CardTitle>Quick actions</CardTitle>
            <div className="grid gap-2">
              <Button asChild variant="secondary" className="justify-start"><Link href="/issuer/companies/new"><Building2 aria-hidden /> New company</Link></Button>
              <Button asChild variant="secondary" className="justify-start"><Link href="/issuer/offerings/new"><FilePlus2 aria-hidden /> New offering</Link></Button>
              {live[0] && <Button asChild variant="secondary" className="justify-start"><Link href={`/issuer/offerings/${live[0].id}?tab=updates`}><Megaphone aria-hidden /> Post an investor update</Link></Button>}
              {live[0] && <Button asChild variant="secondary" className="justify-start"><Link href={`/issuer/offerings/${live[0].id}?tab=investors`}><Users aria-hidden /> View cap table</Link></Button>}
            </div>
          </Card>
          <Card>
            <CardTitle>Recent activity</CardTitle>
            {isLoading ? <Skeleton className="h-20 w-full" /> : data?.activity.length ? (
              <ul className="space-y-2.5">{data.activity.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-3 text-body-sm"><span>{a.text}</span><span className="shrink-0 text-right"><span className="num block">{dusd(a.amount, 0)}</span><span className="text-label text-fg-muted">{ago(a.at)}</span></span></li>))}</ul>
            ) : <p className="text-body-sm text-fg-tertiary">Subscriptions and trades will appear here.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
