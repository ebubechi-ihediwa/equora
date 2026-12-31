'use client';
import { assetWords } from '@equora/shared';
import { Download, Megaphone, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { Stat } from '@/components/shared/stat';
import { date, dusd, dusdExact, pct, shares } from '../market/format';
import { useIssuerOfferingsQuery } from '../market/market-api';
import { pctOf } from './dashboard';
import { useIssuerDashboardQuery, useOfferingInvestorsQuery, useOfferingUpdatesQuery, usePostUpdateMutation, type InvestorRow } from './issuer-api';

const msg = (e: unknown) => (e as { data?: { message?: string }; message?: string })?.data?.message ?? (e as { message?: string })?.message ?? 'Something went wrong.';
const short = (w: string) => `${w.slice(0, 6)}…${w.slice(-6)}`;

export function capTableCsv(rows: InvestorRow[], ticker: string) {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const head = ['Wallet', 'Name', `${ticker} held`, `${ticker} subscribed`, 'Invested (DUSD)', 'Ownership of offering %', 'First subscribed'];
  const lines = rows.map((r) => [r.walletAddress, r.name ?? '', r.balance, r.subscribed, dusdExact(r.invested), (r.ownershipBps / 100).toFixed(2), r.firstAt?.slice(0, 10) ?? ''].map(esc).join(','));
  return [head.join(','), ...lines].join('\n');
}

function Investors({ id, ticker }: { id: string; ticker: string }) {
  const { data, isLoading, error, refetch } = useOfferingInvestorsQuery(id);
  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState onRetry={refetch} />;
  if (!data?.length) return <EmptyState title="No investors yet" description="Confirmed subscriptions and share holders will appear here, with each wallet’s stake." />;
  const download = () => {
    const url = URL.createObjectURL(new Blob([capTableCsv(data, ticker)], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${ticker}-cap-table.csv` }); a.click(); URL.revokeObjectURL(url);
  };
  return (
    <Card className="gap-3">
      <div className="flex items-center justify-between"><CardTitle>Cap table <span className="font-normal text-fg-muted">({data.length})</span></CardTitle><Button size="sm" variant="secondary" onClick={download}><Download aria-hidden /> Export CSV</Button></div>
      <div className="overflow-x-auto"><Table>
        <THead><Tr><Th>Holder</Th><Th numeric>Holds</Th><Th numeric>Subscribed</Th><Th numeric>Invested</Th><Th numeric>Stake</Th></Tr></THead>
        <TBody>{data.map((r) => (
          <Tr key={r.walletAddress}><Td><span className="font-medium">{r.name ?? 'Market buyer'}</span><span className="num block text-label text-fg-muted" title={r.walletAddress}>{short(r.walletAddress)}</span></Td>
            <Td numeric>{shares(r.balance)}</Td><Td numeric>{shares(r.subscribed)}</Td><Td numeric>{dusd(r.invested, 0)}</Td><Td numeric>{pct(r.ownershipBps)}</Td></Tr>))}</TBody>
      </Table></div>
      <p className="text-label text-fg-muted">“Holds” reflects the on-chain balance synced by Equora. “Subscribed” is what the wallet bought directly from you.</p>
    </Card>
  );
}

function Updates({ id, ticker, canPost }: { id: string; ticker: string; canPost: boolean }) {
  const { data } = useOfferingUpdatesQuery(id); const [post, { isLoading }] = usePostUpdateMutation();
  const [title, setTitle] = useState(''); const [message, setMessage] = useState('');
  const ok = title.trim().length >= 3 && message.trim().length >= 10;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardTitle>Post an update to {ticker} investors</CardTitle>
        {canPost ? (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); post({ id, title: title.trim(), message: message.trim() }).unwrap().then((r) => { toast.success(`Sent to ${r.recipients} investor${r.recipients === 1 ? '' : 's'}`); setTitle(''); setMessage(''); }).catch((x) => toast.error(msg(x))); }}>
            <Field id="u-title" label="Headline" hint="e.g. “Pilot with a Lagos retailer is live”"><Input id="u-title" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field id="u-msg" label="Message" hint={`${message.trim().length}/600. Shareholders get an in-app and push notification.`}><textarea id="u-msg" maxLength={600} value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-28 w-full rounded-md border border-border bg-surface-deep px-3 py-2 text-body-sm text-fg focus-visible:border-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand" /></Field>
            <Button type="submit" loading={isLoading} disabled={!ok}><Megaphone aria-hidden /> Send update</Button>
          </form>
        ) : <p className="text-body-sm text-fg-tertiary">You can send updates once the offering is live.</p>}
      </Card>
      <Card>
        <CardTitle>Sent updates</CardTitle>
        {data?.length ? <ul className="space-y-3">{data.map((u) => <li key={u.id} className="flex items-start justify-between gap-3 text-body-sm"><span>{u.title}</span><span className="shrink-0 text-right text-label text-fg-muted">{date(u.at)}<br />{u.recipients ?? 0} recipient{u.recipients === 1 ? '' : 's'}</span></li>)}</ul> : <p className="text-body-sm text-fg-tertiary">Nothing sent yet. Regular updates build investor trust.</p>}
      </Card>
    </div>
  );
}

export function OfferingDetail({ id }: { id: string }) {
  const params = useSearchParams(); const [tab, setTab] = useState(params.get('tab') ?? 'overview');
  const { data: offerings, isLoading, error, refetch } = useIssuerOfferingsQuery();
  const { data: dash } = useIssuerDashboardQuery();
  const o = offerings?.find((x) => x.id === id); const d = dash?.offerings.find((x) => x.id === id);
  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState onRetry={refetch} />;
  if (!o) return <EmptyState title="Offering not found" description="It may have been deleted." action={<Button asChild><Link href="/issuer/offerings">Back to offerings</Link></Button>} />;
  const live = ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'].includes(o.status); const p = d ? pctOf(d.sold, d.totalShares) : 0;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3"><StatusBadge status={o.status} /><span className="text-body-sm text-fg-tertiary">{o.company.name} · {date(o.startDate)} → {date(o.endDate)}</span>
        {['DRAFT', 'REJECTED'].includes(o.status) && <Button asChild size="sm" variant="secondary" className="ml-auto"><Link href={`/issuer/offerings/${o.id}/edit`}><Pencil aria-hidden /> Edit terms</Link></Button>}</div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="investors">Investors</TabsTrigger><TabsTrigger value="updates">Updates</TabsTrigger></TabsList>
        <TabsContent value="overview" className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Raised" value={d ? dusd(d.raised, 0) : '—'} hint={`of ${dusd(o.offeringTarget, 0)} target`} />
            <Stat label="Shares sold" value={d ? shares(d.sold) : '—'} hint={`${shares(o.availableShares)} still available`} />
            <Stat label="Investors" value={String(d?.investors ?? 0)} hint={`${d?.holders ?? 0} holders on-chain`} />
            <Stat label="Price" value={dusd(o.pricePerShare)} hint={assetWords(o.company.assetClass).showEquityPct ? `${pct(o.equityBps)} of company offered` : 'Supporter tokens, not equity'} />
          </div>
          {live && <Card><CardTitle>Subscription progress</CardTitle><Progress value={p} label={`${p}% subscribed`} /><p className="text-label text-fg-muted">{p}% subscribed{d?.pendingSubscriptions ? ` · ${d.pendingSubscriptions} pending confirmation` : ''}</p></Card>}
          {d && d.market.lastPrice !== null || (d && d.market.openOrders > 0) ? (
            <Card><CardTitle>Secondary market</CardTitle>
              <div className="grid gap-3 sm:grid-cols-4"><Stat label="Last price" value={d?.market.lastPrice ? dusd(d.market.lastPrice) : '—'} /><Stat label="Best bid / ask" value={`${d?.market.bestBid ? dusd(d.market.bestBid) : '—'} / ${d?.market.bestAsk ? dusd(d.market.bestAsk) : '—'}`} /><Stat label="Volume 24h" value={d ? dusd(d.market.volume24h, 0) : '—'} hint={`${d?.market.trades24h ?? 0} trades`} /><Stat label="Open orders" value={String(d?.market.openOrders ?? 0)} /></div></Card>
          ) : null}
          {!live && <Card><CardTitle>What happens next</CardTitle><p className="text-body-sm text-fg-tertiary">{o.status === 'DRAFT' ? 'Finish your terms and submit this offering for review.' : o.status === 'PENDING_REVIEW' ? 'An admin is reviewing your offering. You’ll be notified.' : o.status === 'APPROVED' ? 'Approved. An admin deploys and verifies the Testnet contracts, then opens it to investors.' : o.reviewNote ?? 'Update the terms and resubmit.'}</p></Card>}
          <Card><CardTitle>Terms</CardTitle><dl className="grid gap-x-8 gap-y-1 text-body-sm sm:grid-cols-2">
            {([['Total shares', shares(o.totalShares)], ['Per investor', `${shares(o.minimumSubscription ?? '1')} – ${shares(o.maximumSubscription ?? o.totalShares)}`], ['Share class', o.shareClass], ['Eligibility', o.eligibilityNotes ?? 'Standard review']] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-border py-1.5"><dt className="text-fg-muted">{k}</dt><dd className="num text-right">{v}</dd></div>)}</dl></Card>
        </TabsContent>
        <TabsContent value="investors"><Investors id={id} ticker={o.ticker} /></TabsContent>
        <TabsContent value="updates"><Updates id={id} ticker={o.ticker} canPost={live} /></TabsContent>
      </Tabs>
    </div>
  );
}
