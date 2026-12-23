import { describe, expect, it } from 'vitest';
import type { PortfolioDto } from '@/features/market/market-api';
import { scopePortfolio } from './scope';

const A = 'GA'.padEnd(56, 'A');
const B = 'GB'.padEnd(56, 'B');
const h = (walletAddress: string, referenceValue: string) =>
  ({ walletAddress, tokenContractId: 'C', offeringId: 'o', ticker: 'T', company: { name: 'n', slug: 's' }, balance: '1', referencePrice: '1', referenceValue });
const data: PortfolioDto = {
  source: 'chain', disclosure: '', paymentDecimals: 7,
  funds: [{ walletAddress: A, dusd: '200000000000' }, { walletAddress: B, dusd: '0' }],
  holdings: [h(A, '5'), h(B, '7')],
};

describe('scopePortfolio', () => {
  it('limits funds and holdings to the connected wallet', () => {
    const s = scopePortfolio(data, B, 'wallet');
    expect(s.data?.funds).toEqual([{ walletAddress: B, dusd: '0' }]);
    expect(s.data?.holdings.map((x) => x.referenceValue)).toEqual(['7']);
    expect(s.address).toBe(B);
    expect(s.walletCount).toBe(2);
  });
  it('covers every wallet when scope is all or nothing is connected', () => {
    expect(scopePortfolio(data, B, 'all').data?.funds).toHaveLength(2);
    const none = scopePortfolio(data, null, 'wallet');
    expect(none.address).toBeNull();
    expect(none.data?.holdings).toHaveLength(2);
  });
  it('gives an empty view for a connected wallet with no balances', () => {
    expect(scopePortfolio(data, 'GX', 'wallet').data?.funds).toEqual([]);
  });
});
