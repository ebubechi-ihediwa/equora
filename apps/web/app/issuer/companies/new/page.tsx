'use client';
import { PageHeader } from '@/components/shared/page-header';
import { CompanyWizard } from '@/features/issuer/company-wizard';

export default function NewCompany() {
  return (
    <>
      <PageHeader title="Set up your listing" description="Four short steps. Your progress is saved as a private draft." />
      <div className="mt-6"><CompanyWizard /></div>
    </>
  );
}
