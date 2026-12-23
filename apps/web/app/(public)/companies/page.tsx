import type { Metadata } from 'next';
import { CompaniesHeader, CompanyDirectory } from '@/features/companies/company-directory';

export const metadata: Metadata = { title: 'Companies' };

export default function CompaniesPage() {
  return (
    <div className="mx-auto max-w-[84rem] px-[clamp(20px,3vw,40px)]">
      <CompaniesHeader />
      <CompanyDirectory />
    </div>
  );
}
