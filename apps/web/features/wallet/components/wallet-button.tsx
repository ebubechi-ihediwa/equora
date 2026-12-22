'use client';
import { AlertTriangle, BadgeCheck, ChevronDown, Copy, LogOut, ShieldAlert, Wallet } from 'lucide-react';
import { NetworkStellarTestnet } from '@web3icons/react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAppSelector } from '@/store/hooks';
import { useWallet } from '../hooks/use-wallet';

export const shortKey = (k: string) => `${k.slice(0, 4)}…${k.slice(-4)}`;

export function NetworkIndicator() {
  const { status, networkState } = useWallet();
  if (status !== 'connected') return <Badge tone="warning" title="All activity runs on Stellar Testnet with demo assets"><NetworkStellarTestnet variant="mono" size={14} aria-hidden /> Testnet · demo</Badge>;
  if (networkState === 'mismatch') return <Badge tone="danger"><AlertTriangle className="size-3.5" aria-hidden /> Wrong network</Badge>;
  if (networkState === 'unknown') return <Badge tone="warning" title="This wallet doesn't report its network. Make sure it's set to Testnet.">Testnet · unverified</Badge>;
  return <Badge tone="success"><NetworkStellarTestnet variant="mono" size={14} aria-hidden /> Testnet</Badge>;
}

export function WalletButton() {
  const w = useWallet();
  const authed = useAppSelector((s) => s.auth.status === 'authenticated');

  if (w.status !== 'connected' || !w.address) {
    return <Button variant="secondary" size="sm" loading={w.status === 'connecting'} onClick={w.open}><Wallet aria-hidden /> Connect wallet</Button>;
  }
  const address = w.address;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm" aria-label={`Wallet ${address}`}>
          {w.networkState === 'mismatch' ? <ShieldAlert className="text-danger-fg" aria-hidden /> : w.isVerified ? <BadgeCheck className="text-brand" aria-hidden /> : <Wallet aria-hidden />}
          <span className="num">{shortKey(address)}</span><ChevronDown className="size-3.5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>
          <span className="block text-fg-secondary">{w.providerId}</span>
          <span className="num block break-all text-fg">{address}</span>
        </DropdownMenuLabel>
        <div className="flex flex-col gap-2 px-3 pb-2 text-label">
          <div className="flex items-center justify-between"><span className="text-fg-muted">Network</span><NetworkIndicator /></div>
          <div className="flex items-center justify-between"><span className="text-fg-muted">Ownership</span>
            {w.isVerified ? <Badge tone="success"><BadgeCheck className="size-3.5" aria-hidden /> Verified</Badge> : <Badge tone="warning">Not verified</Badge>}
          </div>
          {w.networkState === 'mismatch' && <p role="alert" className="text-danger">Switch your wallet to Stellar Testnet. Transactions are disabled until you do.</p>}
        </div>
        <DropdownMenuSeparator />
        {!w.isVerified && authed && (
          <DropdownMenuItem onSelect={async () => {
            const r = await w.verifyOwnership();
            r.ok ? toast.success('Wallet verified', { description: 'Ownership confirmed with a signed message.' }) : toast.error('Verification failed', { description: r.message });
          }}><BadgeCheck aria-hidden /> Verify ownership</DropdownMenuItem>
        )}
        {w.networkState !== 'ok' && <DropdownMenuItem onSelect={() => void w.recheckNetwork()}>Re-check network</DropdownMenuItem>}
        <DropdownMenuItem onSelect={() => { void navigator.clipboard.writeText(address); toast('Address copied'); }}><Copy aria-hidden /> Copy address</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void w.disconnect()}><LogOut aria-hidden /> Disconnect</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
