'use client';
import { PageHeader } from '@/components/shared/page-header';
import { BalanceHero } from '@/features/overview/balance-hero';
import { GetStarted } from '@/features/overview/get-started';
import { Holdings, RecentActivity } from '@/features/overview/holdings-activity';
import { TourButton, useOverviewTour } from '@/features/overview/tour';
import { usePortfolioQuery } from '@/features/market/market-api';
import { useAppSelector } from '@/store/hooks';

export default function InvestorOverview() {
  const name = useAppSelector((s) => s.auth.user?.displayName.split(' ')[0]);
  const { data, isLoading } = usePortfolioQuery();
  const startTour = useOverviewTour(!isLoading);
  return (
    <>
      <PageHeader title={`Welcome${name ? `, ${name}` : ''}`} description="Your balance, setup progress and recent activity." actions={<TourButton onStart={() => void startTour()} />} />
      <BalanceHero data={data} loading={isLoading} />
      <GetStarted data={data} />
      <div className="grid gap-4 lg:grid-cols-2"><Holdings data={data} /><RecentActivity /></div>
    </>
  );
}
