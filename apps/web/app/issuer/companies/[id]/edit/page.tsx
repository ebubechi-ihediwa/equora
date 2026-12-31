'use client';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState, LoadingState } from '@/components/shared/states';
import { CompanyWizard } from '@/features/issuer/company-wizard';
import { useIssuerCompaniesQuery } from '@/features/market/market-api';

export default function EditCompany() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useIssuerCompaniesQuery();
  const c = data?.find((x) => x.id === id);
  return (
    <>
      <PageHeader title={c ? `Edit ${c.name}` : 'Edit listing'} description="Update your profile, then save a draft or submit it for review." />
      <div className="mt-6">{isLoading ? <LoadingState /> : !c ? <EmptyState title="Company not found" /> : ['DRAFT', 'REJECTED'].includes(c.status) ? <CompanyWizard existing={c} /> : <EmptyState title="This company is locked" description="Only draft or rejected companies can be edited." />}</div>
    </>
  );
}
