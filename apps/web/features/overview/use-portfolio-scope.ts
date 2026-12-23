'use client';
import { useMemo } from 'react';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { usePortfolioQuery } from '@/features/market/market-api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setPortfolioScope } from '@/store/ui-slice';
import { scopePortfolio } from './scope';

/** The portfolio narrowed to the connected wallet by default, shared by every component that shows balances. */
export function usePortfolioScope() {
  const query = usePortfolioQuery();
  const address = useAppSelector((s) => s.wallet.address);
  const scope = useAppSelector((s) => s.ui.portfolioScope);
  const dispatch = useAppDispatch();
  const w = useWallet();
  const scoped = useMemo(() => scopePortfolio(query.data, address, scope), [query.data, address, scope]);
  return {
    ...query,
    ...scoped,
    connected: !!address,
    verified: w.isVerified,
    scope,
    setScope: (v: 'wallet' | 'all') => dispatch(setPortfolioScope(v)),
  };
}
