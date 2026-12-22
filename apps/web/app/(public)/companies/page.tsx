import type { Metadata } from 'next';
import { PageHeader } from '@/components/shared/page-header';
import { CompanyDirectory } from '@/features/companies/company-directory';

export const metadata: Metadata = { title: 'Companies' };

export default function CompaniesPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <PageHeader title="Companies" description="Discover fictional technology and Web3 companies raising demo equity on Stellar Testnet." />
      <CompanyDirectory />
    </div>
  );
}
