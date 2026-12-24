'use client';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { ReviewCenter } from '@/features/admin/review-center';

export default function AdminReviewCenterPage() {
  return (
    <>
      <PageHeader title="Reviews" description="Review companies, offerings and investor eligibility. Rejections need a reason the applicant will see." />
      <div className="mt-6"><Suspense><ReviewCenter /></Suspense></div>
    </>
  );
}
