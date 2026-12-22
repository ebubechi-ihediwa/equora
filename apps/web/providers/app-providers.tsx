'use client';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { ConnectWalletModal } from '@/features/wallet/components/connect-wallet-modal';
import { restoreWallet } from '@/features/wallet/wallet-slice';
import { config } from '@/lib/config';
import { makeStore, type AppStore } from '@/store';
import { sessionEnded, sessionStarted } from '@/store/auth-slice';

/** Restores the session from the httpOnly refresh cookie, and the wallet from the remembered provider id. */
async function bootstrap(store: AppStore, isCancelled: () => boolean) {
  try {
    const res = await fetch(`${config.apiUrl}/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'x-equora-client': 'web' } });
    const body = await res.json();
    if (isCancelled()) return; // StrictMode double-mount: only the live effect may apply the result
    if (body?.success) store.dispatch(sessionStarted({ accessToken: body.data.accessToken, user: body.data.user }));
    else store.dispatch(sessionEnded());
  } catch {
    store.dispatch(sessionEnded());
  }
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
        {children}
        <ConnectWalletModal />
        <Toaster />
      </TooltipProvider>
    </Provider>
  );
}
