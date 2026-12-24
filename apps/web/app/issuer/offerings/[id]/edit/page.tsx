'use client';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState, LoadingState } from '@/components/shared/states';
import { useIssuerOfferingsQuery } from '@/features/market/market-api';
import { OfferingWizard } from '@/features/issuer/offering-wizard';

export default function EditOffering() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useIssuerOfferingsQuery();
  const o = data?.find((x) => x.id === id);
  return (
    <>
      <PageHeader title={o ? `Edit ${o.ticker}` : 'Edit offering'} description="Adjust the terms, then save a draft or submit for review." />
      <div className="mt-6">{isLoading ? <LoadingState /> : !o ? <EmptyState title="Offering not found" /> : ['DRAFT', 'REJECTED'].includes(o.status) ? <OfferingWizard existing={o} /> : <EmptyState title="This offering is locked" description="Only draft or rejected offerings can be edited." />}</div>
    </>
  );
}
