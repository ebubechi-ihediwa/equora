'use client';
import { Pause, Play, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { date, dusd, shares } from '../market/format';
import { useActivateOfferingMutation, useAdminOfferingsQuery, useDeployOfferingMutation, type OfferingDto } from '../market/market-api';
import { usePauseOfferingMutation, useSetOracleMutation, useAdminSystemQuery } from './admin-api';
import { errMsg } from './util';

const CID = /^C[A-Z2-7]{55}$/;
const short = (c: string) => `${c.slice(0, 6)}…${c.slice(-6)}`;

function ManualActivate({ id }: { id: string }) {
  const [token, setToken] = useState(''); const [off, setOff] = useState(''); const [activate, { isLoading }] = useActivateOfferingMutation();
  return (
    <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); activate({ id, tokenContractId: token.trim(), offeringContractId: off.trim() }).unwrap().then(() => toast.success('Offering opened')).catch((x) => toast.error(errMsg(x))); }}>
      <Input aria-label="Equity token contract ID" placeholder="Equity token contract ID (C…)" value={token} onChange={(e) => setToken(e.target.value)} className="num" />
      <Input aria-label="Offering contract ID" placeholder="Offering contract ID (C…)" value={off} onChange={(e) => setOff(e.target.value)} className="num" />
      <Button type="submit" size="sm" loading={isLoading} disabled={!CID.test(token.trim()) || !CID.test(off.trim())}>Verify &amp; open</Button>
    </form>
  );
}

function OracleRow({ o }: { o: OfferingDto }) {
  const { data: sys } = useAdminSystemQuery(); const [save, { isLoading }] = useSetOracleMutation();
  const [symbol, setSymbol] = useState(o.oracleSymbol ?? ''); const [divisor, setDivisor] = useState(o.oracleDivisor ?? '1');
  if (!sys?.oracle.contractId) return <p className="text-label text-fg-muted">No price oracle is configured (set ORACLE_CONTRACT_ID). Order prices are checked against the last trade instead.</p>;
  return (
    <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); save({ id: o.id, symbol: symbol.trim().toUpperCase(), divisor: symbol.trim() ? divisor.trim() : undefined }).unwrap().then(() => toast.success(symbol.trim() ? `Anchored to the ${symbol.trim().toUpperCase()} feed` : 'Feed cleared')).catch((x) => toast.error(errMsg(x))); }}>
      <Input aria-label="Price feed symbol" placeholder="Feed symbol, e.g. XAU (blank to clear)" value={symbol} onChange={(e) => setSymbol(e.target.value)} className="num uppercase" />
      <Input aria-label="Feed units per share" placeholder="Feed units per share, e.g. 31.1034768" value={divisor} onChange={(e) => setDivisor(e.target.value)} className="num" disabled={!symbol.trim()} />
      <Button type="submit" size="sm" loading={isLoading}>Save feed</Button>
    </form>
  );
}

function Row({ o }: { o: OfferingDto }) {
  const [deploy, { isLoading: deploying }] = useDeployOfferingMutation(); const [pause, { isLoading: pausing }] = usePauseOfferingMutation(); const [manual, setManual] = useState(false); const [feed, setFeed] = useState(false);
  const sold = BigInt(o.totalShares) - BigInt(o.availableShares); const p = BigInt(o.totalShares) > 0n ? Number((sold * 10_000n) / BigInt(o.totalShares)) / 100 : 0;
  const live = ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'].includes(o.status);
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><CardTitle>{o.company.name} — <span className="num">{o.ticker}</span></CardTitle><p className="num text-label text-fg-muted">{shares(o.totalShares)} shares @ {dusd(o.pricePerShare)} · {date(o.startDate)} → {date(o.endDate)}</p></div>
        <StatusBadge status={o.status} />
      </div>
      {live && <div><Progress value={p} label={`${p}% subscribed`} /><p className="mt-1 text-label text-fg-muted">{p}% subscribed · {shares(sold)} of {shares(o.totalShares)} shares</p></div>}
      {o.tokenContractId && o.offeringContractId && <p className="num text-label text-fg-muted" title={`${o.tokenContractId}\n${o.offeringContractId}`}>Token {short(o.tokenContractId)} · Offering {short(o.offeringContractId)}</p>}
      {o.status === 'APPROVED' && (
        <p className="flex items-start gap-2 text-label text-fg-muted" role="status">
          <span className="relative mt-1 flex size-2.5 shrink-0" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2.5 rounded-full bg-brand" />
          </span>
          <span><span className="font-medium text-fg">Deploying contracts…</span> Equora is deploying and verifying the Testnet contracts, then opens the offering automatically (about a minute).</span>
        </p>
      )}
      {o.status === 'REJECTED' && o.reviewNote && <p className="text-label text-danger-fg">Rejected: {o.reviewNote}</p>}
      <div className="flex flex-wrap gap-2">
        {o.status === 'APPROVED' && <Button size="sm" variant="secondary" loading={deploying} onClick={() => deploy(o.id).unwrap().then((r) => toast.success(r.started ? 'Deployment started' : 'Deployment already running')).catch((x) => toast.error(errMsg(x)))}><RefreshCw aria-hidden /> Retry deployment</Button>}
        {o.status === 'APPROVED' && <Button size="sm" variant="ghost" onClick={() => setManual((m) => !m)}>{manual ? 'Hide manual entry' : 'Paste contract IDs instead'}</Button>}
        {live && <Button size="sm" variant="ghost" onClick={() => setFeed((f) => !f)}>{feed ? 'Hide price feed' : o.oracleSymbol ? `Price feed: ${o.oracleSymbol}` : 'Price feed'}</Button>}
        {o.status === 'OPEN' && <Button size="sm" variant="secondary" loading={pausing} onClick={() => pause({ id: o.id, paused: true }).unwrap().then(() => toast.success('Subscriptions paused')).catch((x) => toast.error(errMsg(x)))}><Pause aria-hidden /> Pause subscriptions</Button>}
        {o.status === 'PAUSED' && <Button size="sm" loading={pausing} onClick={() => pause({ id: o.id, paused: false }).unwrap().then(() => toast.success('Subscriptions resumed')).catch((x) => toast.error(errMsg(x)))}><Play aria-hidden /> Resume</Button>}
      </div>
      {manual && <ManualActivate id={o.id} />}
      {feed && <OracleRow o={o} />}
    </Card>
  );
}

const FILTERS = [['ALL', 'All'], ['LIVE', 'Live'], ['PIPELINE', 'In review & deploy'], ['DONE', 'Closed & rejected']] as const;
const group = (s: string) => (['OPEN', 'FULLY_SUBSCRIBED', 'PAUSED'].includes(s) ? 'LIVE' : ['PENDING_REVIEW', 'APPROVED', 'DRAFT'].includes(s) ? 'PIPELINE' : 'DONE');

export function OfferingsManager() {
  const { data, isLoading, error, refetch } = useAdminOfferingsQuery(undefined, { pollingInterval: 4000, skipPollingIfUnfocused: true });
  const [f, setF] = useState<(typeof FILTERS)[number][0]>('ALL');
  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState onRetry={refetch} />;
  const rows = (data ?? []).filter((o) => o.status !== 'DRAFT' && (f === 'ALL' || group(o.status) === f));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter offerings">{FILTERS.map(([k, l]) => <Button key={k} size="sm" variant={f === k ? 'primary' : 'secondary'} onClick={() => setF(k)}>{l}</Button>)}</div>
      {rows.length ? rows.map((o) => <Row key={o.id} o={o} />) : <EmptyState title="No offerings here" description="Offerings appear once issuers submit them for review." />}
    </div>
  );
}
