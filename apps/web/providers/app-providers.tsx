'use client';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { ConnectWalletModal } from '@/features/wallet/components/connect-wallet-modal';
import { restoreWallet } from '@/features/wallet/wallet-slice';
import { config } from '@/lib/config';
import { LiveSync } from './live-sync';
import { makeStore, type AppStore } from '@/store';
import { exclusiveRefresh } from '@/store/api';
import { sessionEnded, sessionStarted } from '@/store/auth-slice';

type Restored = { accessToken: string; user: Parameters<typeof sessionStarted>[0]['user'] } | null;
let restoring: Promise<Restored> | null = null;

/** One refresh request per page load. Refresh tokens rotate and a reused one revokes the whole session, so StrictMode's second mount must share the first request, not send its own. */
function restoreSession(): Promise<Restored> {
  restoring ??= exclusiveRefresh(async (): Promise<Restored> => {
    try {
      const res = await fetch(`${config.apiUrl}/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'x-equora-client': 'web' } });
      const body = await res.json();
      return body?.success ? { accessToken: body.data.accessToken, user: body.data.user } : null;
    } catch {
      return null;
    }
  }).finally(() => { restoring = null; });
  return restoring;
}

/** Restores the session from the httpOnly refresh cookie, and the wallet from the remembered provider id. */
async function bootstrap(store: AppStore, isCancelled: () => boolean) {
  const session = await restoreSession();
  if (isCancelled()) return; // StrictMode double-mount: only the live effect may apply the result
  store.dispatch(session ? sessionStarted(session) : sessionEnded());
  void store.dispatch(restoreWallet());
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [store] = useState(makeStore); // lazy init: one store per mount
  useEffect(() => {
    let cancelled = false;
    void bootstrap(store, () => cancelled);
    return () => { cancelled = true; };
  }, [store]);
  return (
    <Provider store={store}>
      <TooltipProvider delayDuration={200}>
        <LiveSync />
        {children}
        <ConnectWalletModal />
        <Toaster />
      </TooltipProvider>
    </Provider>
  );
}
