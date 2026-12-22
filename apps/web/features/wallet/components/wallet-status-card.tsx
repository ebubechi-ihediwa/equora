'use client';
import { BadgeCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { useWallet } from '../hooks/use-wallet';
import { NetworkIndicator } from './wallet-button';

/** The wallet journey in one place: connect → network → ownership verification. */
export function WalletStatusCard() {
  const w = useWallet();
  const [verifying, setVerifying] = useState(false);

  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-tile text-brand"><Wallet className="size-5" aria-hidden /></div>
        <div className="flex-1 space-y-1">
          <CardTitle>Stellar wallet</CardTitle>
          <CardDescription>
            {w.status === 'connected' ? 'Connected. Ownership must be verified before you can transact.' : 'Connect a Testnet wallet to subscribe and trade. Your keys never leave the wallet.'}
          </CardDescription>
        </div>
        <NetworkIndicator />
      </div>
      {w.status === 'connected' && w.address ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="num break-all rounded-md bg-surface-deep px-3 py-2 text-label text-fg-secondary" aria-label="Connected address">{w.address}</p>
          {w.isVerified ? <Badge tone="success"><BadgeCheck className="size-3.5" aria-hidden /> Ownership verified</Badge> : (
            <Button size="sm" loading={verifying} disabled={!w.canTransact} onClick={async () => {
              setVerifying(true);
              const r = await w.verifyOwnership();
              setVerifying(false);
              r.ok ? toast.success('Wallet verified') : toast.error('Verification failed', { description: r.message });
            }}>Verify ownership</Button>
          )}
        </div>
      ) : <Button onClick={w.open} loading={w.status === 'connecting'} className="self-start">Connect wallet</Button>}
      {w.networkState === 'mismatch' && <p role="alert" className="text-label text-danger">Your wallet is on a different network. Switch it to Stellar Testnet — signing is disabled until then.</p>}
    </Card>
  );
}
