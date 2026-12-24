'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/shared/states';
import { dusd, shares } from './format';
import { useActivateOfferingMutation, useDeployOfferingMutation, useAdminCompaniesQuery, useAdminEligibilityQuery, useAdminOfferingsQuery, useReviewCompanyMutation, useReviewEligibilityMutation, useReviewOfferingMutation } from './market-api';

const msg = (e: unknown) => (e as { message?: string })?.message ?? 'Something went wrong.';
const CID = /^C[A-Z2-7]{55}$/;

function DeployRow({ id }: { id: string }) {
  const [deploy, { isLoading }] = useDeployOfferingMutation(); const [manual, setManual] = useState(false);
  return (
    <div className="space-y-2">
      <p className="text-label text-fg-muted">Approved. Equora is deploying and verifying the Testnet contracts, then opens the offering automatically. This takes about a minute.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" loading={isLoading} onClick={() => deploy(id).unwrap().then((r) => toast.success(r.started ? 'Deployment started' : 'Deployment already running')).catch((x) => toast.error((x as { data?: { message?: string } })?.data?.message ?? 'Could not start deployment'))}>Retry deployment</Button>
        <Button size="sm" variant="ghost" onClick={() => setManual((m) => !m)}>{manual ? 'Hide manual entry' : 'Paste contract IDs instead'}</Button>
      </div>
      {manual && <ActivateRow id={id} />}
    </div>
  );
}

function ActivateRow({ id }: { id: string }) {
  const [token, setToken] = useState(''); const [off, setOff] = useState('');
  const [activate, { isLoading }] = useActivateOfferingMutation();
  return (
    <form className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); activate({ id, tokenContractId: token.trim(), offeringContractId: off.trim() }).unwrap().then(() => toast.success('Offering opened')).catch((x) => toast.error(msg(x))); }}>
      <Input aria-label="Equity token contract ID" placeholder="Equity token contract ID (C…)" value={token} onChange={(e) => setToken(e.target.value)} className="num" />
      <Input aria-label="Offering contract ID" placeholder="Offering contract ID (C…)" value={off} onChange={(e) => setOff(e.target.value)} className="num" />
      <Button type="submit" size="sm" loading={isLoading} disabled={!CID.test(token.trim()) || !CID.test(off.trim())}>Verify &amp; open</Button>
    </form>
  );
}

export function AdminPanel() {
  const { data: companies, refetch: refetchCompanies } = useAdminCompaniesQuery('PENDING_REVIEW');
  const { data: allOfferings, refetch: refetchOfferings } = useAdminOfferingsQuery(undefined, { pollingInterval: 4000, skipPollingIfUnfocused: true });
  const { data: elig, refetch: refetchElig } = useAdminEligibilityQuery();
  const [reviewCompany] = useReviewCompanyMutation(); const [reviewOffering] = useReviewOfferingMutation(); const [reviewElig] = useReviewEligibilityMutation();
  const pendingOff = allOfferings?.filter((o) => ['PENDING_REVIEW', 'APPROVED'].includes(o.status));
  // Tag invalidation should refresh these lists; refetching explicitly as well means a review never leaves a stale list on screen.
  const refresh = () => { void refetchCompanies(); void refetchOfferings(); void refetchElig(); };
  const done = (m: string) => () => { toast.success(m); refresh(); };
  const fail = (e: unknown) => toast.error(msg(e));

  return (
    <Tabs defaultValue="companies">
      <TabsList>
        <TabsTrigger value="companies">Companies ({companies?.length ?? 0})</TabsTrigger>
        <TabsTrigger value="offerings">Offerings ({pendingOff?.length ?? 0})</TabsTrigger>
        <TabsTrigger value="eligibility">Investors ({elig?.filter((e) => e.eligibilityStatus === 'PENDING').length ?? 0})</TabsTrigger>
      </TabsList>
      <TabsContent value="companies" className="space-y-3">
        {!companies?.length ? <EmptyState title="Nothing to review" description="Submitted companies appear here." /> : companies.map((c) => (
          <Card key={c.id}><div className="flex items-start justify-between gap-3"><div><CardTitle>{c.name}</CardTitle><p className="text-label text-fg-muted">{c.sector} · {c.stage}</p></div><StatusBadge status={c.status} /></div>
            <p className="text-body-sm text-fg-secondary">{c.description}</p>
            <div className="flex gap-2"><Button size="sm" onClick={() => reviewCompany({ id: c.id, decision: 'APPROVE' }).unwrap().then(done('Company approved')).catch(fail)}>Approve</Button>
              <Button size="sm" variant="secondary" onClick={() => reviewCompany({ id: c.id, decision: 'REJECT', note: 'Rejected by admin' }).unwrap().then(done('Company rejected')).catch(fail)}>Reject</Button></div></Card>
        ))}
      </TabsContent>
      <TabsContent value="offerings" className="space-y-3">
        {!pendingOff?.length ? <EmptyState title="Nothing to review" description="Submitted offerings appear here." /> : pendingOff.map((o) => (
          <Card key={o.id}><div className="flex items-start justify-between gap-3"><div><CardTitle>{o.company.name} — <span className="num">{o.ticker}</span></CardTitle>
            <p className="num text-label text-fg-muted">{shares(o.totalShares)} shares @ {dusd(o.pricePerShare)} · target {dusd(o.offeringTarget, 0)}</p></div><StatusBadge status={o.status} /></div>
            {o.status === 'PENDING_REVIEW' ? (
              <div className="flex gap-2"><Button size="sm" onClick={() => reviewOffering({ id: o.id, decision: 'APPROVE' }).unwrap().then(done('Offering approved')).catch(fail)}>Approve</Button>
                <Button size="sm" variant="secondary" onClick={() => reviewOffering({ id: o.id, decision: 'REJECT', note: 'Rejected by admin' }).unwrap().then(done('Offering rejected')).catch(fail)}>Reject</Button></div>
            ) : (<DeployRow id={o.id} />)}
          </Card>
        ))}
      </TabsContent>
      <TabsContent value="eligibility" className="space-y-3">
        {!elig?.length ? <EmptyState title="No requests" description="Investor eligibility requests appear here." /> : elig.map((e) => (
          <Card key={e.id}><div className="flex items-start justify-between gap-3"><div><CardTitle>{e.user?.displayName ?? 'Investor'}</CardTitle><p className="num break-all text-label text-fg-muted">{e.walletAddress}</p></div><StatusBadge status={e.eligibilityStatus} /></div>
            <div className="flex gap-2">{e.eligibilityStatus !== 'APPROVED' && <Button size="sm" onClick={() => reviewElig({ id: e.id, decision: 'APPROVE' }).unwrap().then((r) => { toast.success(r.onChainSynced ? 'Approved and synced on-chain' : 'Approved; on-chain sync will complete at subscription'); refresh(); }).catch(fail)}>Approve</Button>}
              {e.eligibilityStatus === 'APPROVED' ? <Button size="sm" variant="secondary" onClick={() => reviewElig({ id: e.id, decision: 'SUSPEND', reason: 'Suspended by admin' }).unwrap().then(done('Suspended')).catch(fail)}>Suspend</Button>
                : e.eligibilityStatus === 'PENDING' && <Button size="sm" variant="secondary" onClick={() => reviewElig({ id: e.id, decision: 'REJECT', reason: 'Rejected by admin' }).unwrap().then(done('Rejected')).catch(fail)}>Reject</Button>}</div></Card>
        ))}
      </TabsContent>
    </Tabs>
  );
}
