import type { Metadata } from 'next';
import { DemoNotice } from '@/components/shared/demo-notice';
import { MarketList } from '@/features/trading/market-list';

export const metadata: Metadata = { title: 'Markets' };

export default function MarketsPage() {
  return (
    <>
      <DemoNotice compact />
      <MarketList />
    </>
  );
}
