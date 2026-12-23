import type { Metadata } from 'next';
import { MarketList } from '@/features/trading/market-list';

export const metadata: Metadata = { title: 'Markets' };

export default function MarketsPage() {
  return (
    <>
      <MarketList />
    </>
  );
}
