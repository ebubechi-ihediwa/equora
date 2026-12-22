'use client';
import { AlertTriangle, ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/shared/states';
import { DemoNotice } from '@/components/shared/demo-notice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setWalletModal } from '@/store/ui-slice';
import { listProviders, normalizeWalletError, type WalletProviderInfo } from '../services/wallet-kit';
import { cancelConnect, clearWalletError, connectWallet } from '../wallet-slice';

/** Wallet icons are remote URLs supplied by the kit; show an initial tile if one fails to load (offline, blocked, DNS). */
function WalletIcon({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return <span aria-hidden className="flex size-8 items-center justify-center rounded-md bg-brand-tile text-label font-semibold text-brand">{name.slice(0, 1).toUpperCase()}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-8 rounded-md" />;
}

export function ConnectWalletModal() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.walletModalOpen);
  const { status, error } = useAppSelector((s) => s.wallet);
  const [providers, setProviders] = useState<WalletProviderInfo[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    // Re-detect wallets each time the modal opens; keep the previous list visible while refreshing.
    listProviders()
      .then((p) => { if (!cancelled) { setProviders(p); setLoadError(null); } })
      .catch((e) => { if (!cancelled) setLoadError(normalizeWalletError(e).message); });
    return () => { cancelled = true; };
  }, [open]);

  const pick = async (id: string) => {
    setPending(id);
    const res = await dispatch(connectWallet(id));
    setPending((p) => (p === id ? null : p));
    if (connectWallet.fulfilled.match(res)) dispatch(setWalletModal(false)); // only close on a real connection
  };
  const abandon = () => { setPending(null); dispatch(cancelConnect()); };

  return (
    <Dialog open={open} onOpenChange={(o) => { dispatch(setWalletModal(o)); if (!o) { abandon(); dispatch(clearWalletError()); } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect a Stellar wallet</DialogTitle>
          <DialogDescription>Choose a wallet to connect on Stellar Testnet. Equora never sees your private keys.</DialogDescription>
        </DialogHeader>

        {status === 'error' && error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-label text-fg-secondary">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger-fg" aria-hidden /><p>{error}</p>
          </div>
        )}

        {loadError ? <ErrorState title="Couldn't load wallets" message={loadError} /> : !providers ? (
          <div className="flex flex-col gap-2" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : (
          <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-label="Available wallets">
            {providers.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-busy={pending === p.id}
                  onClick={() => pick(p.id)}
                  className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface-deep px-3 py-3 text-left transition-colors hover:border-brand/50 hover:bg-surface-raised aria-busy:border-brand/60"
                >
                  <WalletIcon src={p.icon} name={p.name} />
                  <span className="flex-1 text-body-sm font-medium">{p.name}</span>
                  {pending === p.id ? <Loader2 className="size-4 animate-spin text-brand" aria-label="Connecting" />
                    : p.isAvailable ? <span className="text-micro text-success">Detected</span>
                    : <span className="flex items-center gap-1 text-micro text-fg-muted">Not detected <ExternalLink className="size-3" aria-hidden /></span>}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-start gap-2 text-label text-fg-tertiary">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <p>Connecting only shares your public address. You&apos;ll be asked to prove ownership by signing a message that cannot move funds.</p>
        </div>
        <DemoNotice compact />
        {pending && <p role="status" className="text-label text-fg-tertiary">Waiting for your wallet… approve the request in the wallet window. You can pick a different wallet or cancel.</p>}
        <Button variant="ghost" size="sm" onClick={() => { abandon(); dispatch(setWalletModal(false)); }}>Cancel</Button>
      </DialogContent>
    </Dialog>
  );
}
