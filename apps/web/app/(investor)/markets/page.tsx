import type { Metadata } from 'next';
import { DemoNotice } from '@/components/shared/demo-notice';
import { PageHeader } from '@/components/shared/page-header';
import { MarketList } from '@/features/trading/market-list';

export const metadata: Metadata = { title: 'Markets' };

export default function MarketsPage() {
  return (
    <>
      <PageHeader title="Markets" description="Secondary trading of demo equity tokens on Stellar Testnet. Prices come only from real settled trades." />
      <DemoNotice compact />
      <MarketList />
    </>
  );
}
