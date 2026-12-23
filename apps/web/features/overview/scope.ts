import type { PortfolioDto } from '@/features/market/market-api';

export type PortfolioScope = 'wallet' | 'all';

export interface ScopedPortfolio {
  data: PortfolioDto | undefined;
  /** Wallet the figures belong to, or null when they cover every verified wallet. */
  address: string | null;
  /** How many wallets the figures cover. */
  walletCount: number;
}

/** Narrow a portfolio to one wallet; with no address (or scope "all") it covers every wallet. */
export function scopePortfolio(data: PortfolioDto | undefined, address: string | null, scope: PortfolioScope): ScopedPortfolio {
  if (!data) return { data, address: null, walletCount: 0 };
  const walletCount = new Set([...data.funds.map((f) => f.walletAddress), ...data.holdings.map((h) => h.walletAddress)]).size;
  if (!address || scope === 'all') return { data, address: null, walletCount };
  return {
    data: { ...data, funds: data.funds.filter((f) => f.walletAddress === address), holdings: data.holdings.filter((h) => h.walletAddress === address) },
    address,
    walletCount,
  };
}
