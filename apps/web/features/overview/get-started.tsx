'use client';
import { Check, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { useFaucetMutation, useMyEligibilityQuery, useRequestEligibilityMutation, type PortfolioDto } from '@/features/market/market-api';
import { Skeleton } from '@/components/ui/skeleton';
import { sums } from './balance-hero';

interface Step { key: string; title: string; body: string; done: boolean; waiting?: string; action: React.ReactNode }

/** Guided setup: five real states read from the wallet, the API and the ledger. The first unfinished step carries the action. */
export function GetStarted({ data, loading }: { data: PortfolioDto | undefined; loading?: boolean }) {
  const w = useWallet();
  const [verifying, setVerifying] = useState(false);
  const { data: elig } = useMyEligibilityQuery();
  const [request, { isLoading: requesting }] = useRequestEligibilityMutation();
  const [faucet, { isLoading: faucetBusy }] = useFaucetMutation();
  const { cash, held } = sums(data);
  const mine = elig?.find((e) => e.walletAddress === w.address) ?? elig?.[0];
  const connected = w.status === 'connected' && !!w.address;
  const ready = connected && w.isVerified;
  if (loading) return <section aria-busy aria-label="Get started" className="space-y-3 rounded-card bg-surface-card p-6 ring-1 ring-inset ring-border"><Skeleton className="h-6 w-40" />{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</section>;

  const steps: Step[] = [
    { key: 'connect', title: 'Connect your wallet', body: 'A Stellar Testnet wallet. Your keys never leave it.', done: connected,
      action: <Button size="sm" onClick={w.open} loading={w.status === 'connecting'}>Connect wallet</Button> },
    { key: 'verify', title: 'Verify ownership', body: 'Sign one message to prove the wallet is yours. This moves no funds.', done: w.isVerified,
      action: <Button size="sm" loading={verifying} disabled={!connected || !w.canTransact} onClick={async () => { setVerifying(true); const r = await w.verifyOwnership(); setVerifying(false); if (r.ok) toast.success('Wallet verified'); else toast.error('Verification failed', { description: r.message }); }}>Verify ownership</Button> },
    { key: 'eligible', title: 'Get approved to invest', body: 'An admin approves wallets for the on-chain allowlist.', done: mine?.eligibilityStatus === 'APPROVED',
      waiting: mine?.eligibilityStatus === 'PENDING' ? 'Waiting for admin approval' : mine && mine.eligibilityStatus !== 'APPROVED' ? (mine.reason ?? 'Not approved') : undefined,
      action: <Button size="sm" loading={requesting} disabled={!ready} onClick={() => request({ walletAddress: w.address! }).unwrap().then(() => toast.success('Approval requested')).catch((e: { message?: string }) => toast.error(e.message ?? 'Request failed'))}>Request approval</Button> },
    { key: 'funds', title: 'Get demo DUSD', body: 'Free demo dollars to subscribe and trade with. Not USDC, no value.', done: cash > 0n,
      action: <Button size="sm" loading={faucetBusy} disabled={!ready} onClick={() => faucet().unwrap().then(() => toast.success('10,000 DUSD sent to your wallet')).catch((e: { message?: string }) => toast.error(e.message ?? 'Faucet failed'))}>Get 10,000 DUSD</Button> },
    { key: 'subscribe', title: 'Subscribe to an offering', body: 'Buy your first shares with one wallet signature.', done: held > 0,
      action: <Button asChild size="sm"><Link href="/discover">Explore offerings <ChevronRight aria-hidden /></Link></Button> },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);
  if (doneCount === steps.length) return null;

  return (
    <section data-tour="checklist" aria-label="Get started" className="rounded-card bg-surface-card p-6 ring-1 ring-inset ring-border">
      <div className="flex items-end justify-between gap-4">
        <div><h2 className="text-[20px] font-semibold tracking-[-0.01em]">Get started</h2><p className="mt-1 text-body-sm text-fg-tertiary">Five steps from sign-up to your first share.</p></div>
        <p className="num text-label text-fg-muted">{doneCount} of {steps.length} done</p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-pill bg-surface-deep" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount} aria-label="Setup progress"><div className="h-full rounded-pill bg-brand transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
      <ol className="mt-4 divide-y divide-border">
        {steps.map((s, i) => {
          const active = i === current;
          return (
            <li key={s.key} aria-current={active ? 'step' : undefined} className={cn('flex flex-wrap items-center gap-4 py-4 first:pt-2 last:pb-0', !s.done && !active && 'opacity-60')}>
              <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-pill text-label font-semibold', s.done ? 'bg-brand text-on-brand' : active ? 'bg-brand-tile text-brand ring-1 ring-inset ring-brand' : 'bg-surface-deep text-fg-muted ring-1 ring-inset ring-border')}>
                {s.done ? <Check className="size-4" aria-label="Done" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn('text-body font-medium', s.done && 'text-fg-muted line-through decoration-fg-disabled')}>{s.title}</p>
                {!s.done && <p className="text-label text-fg-muted">{s.waiting ?? s.body}</p>}
              </div>
              {active && !s.waiting && s.action}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
