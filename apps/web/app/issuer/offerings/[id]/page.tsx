'use client';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { OfferingDetail } from '@/features/issuer/offering-detail';

export default function IssuerOffering() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <PageHeader title="Offering" description="Progress, investors, market activity and updates." />
      <div className="mt-6"><Suspense><OfferingDetail id={id} /></Suspense></div>
    </>
  );
}
