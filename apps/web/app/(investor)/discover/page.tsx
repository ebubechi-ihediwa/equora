import type { Metadata } from 'next';
import { PageHeader } from '@/components/shared/page-header';
import { CompanyDirectory } from '@/features/companies/company-directory';
import { OfferingList } from '@/features/market/offering-list';

export const metadata: Metadata = { title: 'Discover' };

export default function DiscoverPage() {
  return (
    <>
      <PageHeader title="Discover" description="Open equity offerings and the approved companies behind them." />
      <h2 className="text-h3 font-semibold">Open offerings</h2>
      <OfferingList />
      <h2 className="mt-4 text-h3 font-semibold">Companies</h2>
      <CompanyDirectory />
    </>
  );
}
