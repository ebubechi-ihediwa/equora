'use client';
import { Droplets, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { useFaucetMutation, useMyEligibilityQuery, useRequestEligibilityMutation } from './market-api';

export function EligibilityCard() {
  const w = useWallet();
  const { data } = useMyEligibilityQuery();
  const [request, { isLoading }] = useRequestEligibilityMutation();
  const mine = data?.find((e) => e.walletAddress === w.address) ?? data?.[0];
  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-tile text-brand"><ShieldCheck className="size-5" aria-hidden /></div>
        <div className="flex-1 space-y-1"><CardTitle>Demo investor eligibility</CardTitle>
          <CardDescription>Equity tokens enforce an on-chain allowlist. An admin approves wallets for this demo; there is no real KYC.</CardDescription></div>
        {mine && <StatusBadge status={mine.eligibilityStatus} />}
      </div>
      {mine ? (
        <p className="text-label text-fg-muted">{mine.eligibilityStatus === 'APPROVED' ? 'Approved. The on-chain allowlist is updated automatically when you subscribe.' : mine.eligibilityStatus === 'PENDING' ? 'Awaiting admin approval.' : (mine.reason ?? 'Not eligible.')}</p>
      ) : w.status === 'connected' && w.isVerified && w.address ? (
        <Button className="self-start" loading={isLoading} onClick={() => request({ walletAddress: w.address! }).unwrap().then(() => toast.success('Eligibility requested'))}>Request eligibility</Button>
      ) : <p className="text-label text-fg-muted">Connect and verify a wallet to request eligibility.</p>}
    </Card>
  );
}

export function FaucetCard() {
  const w = useWallet();
  const [faucet, { isLoading }] = useFaucetMutation();
  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-tile text-brand"><Droplets className="size-5" aria-hidden /></div>
        <div className="flex-1 space-y-1"><CardTitle>Demo funds (DUSD)</CardTitle>
          <CardDescription>DUSD is Equora&apos;s demo dollar on Stellar Testnet. It is not USDC and has no value. Your wallet also needs a funded Testnet account (Friendbot) to pay network fees.</CardDescription></div>
      </div>
      <Button variant="secondary" className="self-start" disabled={!w.isVerified} loading={isLoading}
        onClick={() => faucet().unwrap().then(() => toast.success('10,000 DUSD sent to your wallet')).catch((e: { message?: string }) => toast.error(e.message ?? 'Faucet failed'))}>
        Get 10,000 DUSD
      </Button>
    </Card>
  );
}
