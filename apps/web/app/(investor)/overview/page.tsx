'use client';
import { PageHeader } from '@/components/shared/page-header';
import { BalanceHero } from '@/features/overview/balance-hero';
import { GetStarted } from '@/features/overview/get-started';
import { Holdings, RecentActivity } from '@/features/overview/holdings-activity';
import { TourButton, useOverviewTour } from '@/features/overview/tour';
import { usePortfolioScope } from '@/features/overview/use-portfolio-scope';
import { useAppSelector } from '@/store/hooks';

export default function InvestorOverview() {
  const name = useAppSelector((s) => s.auth.user?.displayName.split(' ')[0]);
  const scope = usePortfolioScope();
  const { data, isLoading } = scope;
  const startTour = useOverviewTour(!isLoading);
  return (
    <>
      <PageHeader title={`Welcome${name ? `, ${name}` : ''}`} description="Your balance, setup progress and recent activity." actions={<TourButton onStart={() => void startTour()} />} />
      <BalanceHero data={data} loading={isLoading} scope={scope} />
      <GetStarted data={data} loading={isLoading} />
      <div className="grid gap-4 lg:grid-cols-2"><Holdings data={data} loading={isLoading} /><RecentActivity /></div>
    </>
  );
}
