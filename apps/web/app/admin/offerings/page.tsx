'use client';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { OfferingsManager } from '@/features/admin/offerings-manager';

export default function AdminOfferingsManagerPage() {
  return (
    <>
      <PageHeader title="Offerings" description="Track every offering from review to live. Contracts deploy automatically after approval." />
      <div className="mt-6"><Suspense><OfferingsManager /></Suspense></div>
    </>
  );
}
