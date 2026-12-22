'use client';
import { PageHeader } from '@/components/shared/page-header';
import { AdminPanel } from '@/features/market/admin-panel';

export default function AdminOverview() {
  return (
    <>
      <PageHeader title="Administration" description="Review companies and offerings, manage demo eligibility and open verified offerings. Every action is audited." />
      <AdminPanel />
    </>
  );
}
