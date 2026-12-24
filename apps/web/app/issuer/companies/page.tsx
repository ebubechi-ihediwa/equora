'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { CompanyList } from '@/features/issuer/company-list';

export default function IssuerCompanies() {
  return (
    <>
      <PageHeader title="Companies" description="Your company profiles and where each one is in review." actions={<Button asChild><Link href="/issuer/companies/new">New company</Link></Button>} />
      <div className="mt-6"><CompanyList /></div>
    </>
  );
}
