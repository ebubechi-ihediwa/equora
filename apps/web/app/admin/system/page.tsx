'use client';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { SystemStatusPanel } from '@/features/admin/system';

export default function AdminSystemStatusPanelPage() {
  return (
    <>
      <PageHeader title="System status" description="Connection and configuration checks for the platform." />
      <div className="mt-6"><Suspense><SystemStatusPanel /></Suspense></div>
    </>
  );
}
