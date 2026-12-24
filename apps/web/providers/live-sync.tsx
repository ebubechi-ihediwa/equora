'use client';
import { useEffect } from 'react';
import { api } from '@/store/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

const LIVE_TAGS = ['Notifications', 'Wallets', 'Companies', 'Offerings', 'Portfolio', 'Txs', 'Issuer', 'Admin', 'Eligibility', 'Markets', 'Orders', 'Trades'] as const;
const INTERVAL_MS = 15_000;

/**
 * Keeps what is on screen current without a refresh: while signed in and the tab is visible, active queries are refetched
 * on an interval, when the tab regains focus, and when the network returns. Only queries a component is showing refetch.
 */
export function LiveSync() {
  const dispatch = useAppDispatch();
  const authed = useAppSelector((s) => s.auth.status === 'authenticated');
  useEffect(() => {
    if (!authed) return;
    const refresh = () => { if (document.visibilityState === 'visible') dispatch(api.util.invalidateTags([...LIVE_TAGS])); };
    const id = window.setInterval(refresh, INTERVAL_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', refresh); window.removeEventListener('online', refresh); };
  }, [authed, dispatch]);
  return null;
}
