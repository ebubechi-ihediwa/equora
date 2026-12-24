'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { OfferingWizard } from '@/features/issuer/offering-wizard';

function Wizard() {
  const company = useSearchParams().get('company') ?? undefined;
  return <OfferingWizard companyId={company} />;
}

export default function NewOffering() {
  return (
    <>
      <PageHeader title="Create an offering" description="Set the terms of your raise in four guided steps. Progress is saved as a private draft." />
      <div className="mt-6"><Suspense><Wizard /></Suspense></div>
    </>
  );
}
