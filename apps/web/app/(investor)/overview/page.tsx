'use client';
import { Compass } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Stat } from '@/components/shared/stat';
import { WalletStatusCard } from '@/features/wallet/components/wallet-status-card';
import { EligibilityCard, FaucetCard } from '@/features/market/investor-panels';
import { dusd } from '@/features/market/format';
import { usePortfolioQuery } from '@/features/market/market-api';
import { useAppSelector } from '@/store/hooks';

export default function InvestorOverview() {
  const name = useAppSelector((s) => s.auth.user?.displayName.split(' ')[0]);
  const { data } = usePortfolioQuery();
  const held = data?.holdings.length ?? 0;
  const value = data?.holdings.reduce((a, h) => a + BigInt(h.referenceValue), 0n) ?? 0n;
  const cash = data?.funds.reduce((a, f) => a + BigInt(f.dusd), 0n) ?? 0n;
  return (
    <>
      <PageHeader title={`Welcome${name ? `, ${name}` : ''}`} description="Your portfolio, activity and available offerings at a glance." />
      <WalletStatusCard />
      <div className="grid gap-4 lg:grid-cols-2"><EligibilityCard /><FaucetCard /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Companies held" value={String(held)} />
        <Stat label="DUSD balance" value={dusd(cash)} hint="Read from the chain" />
        <Stat label="Portfolio value" value={held ? dusd(value) : '—'} hint="At offering price (reference)" />
      </div>
      {held === 0 && <EmptyState icon={Compass} title="You don't hold any shares yet" description="Explore companies to find an open equity offering." action={<Button asChild><Link href="/discover">Explore offerings</Link></Button>} />}
    </>
  );
}
