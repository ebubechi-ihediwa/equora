'use client';
import { PageHeader } from '@/components/shared/page-header';
import { AdminDashboard } from '@/features/admin/dashboard';

export default function AdminOverview() {
  return (
    <>
      <PageHeader title="Administration" description="Your review queue, platform health and recent activity. Every action is audited." />
      <div className="mt-6"><AdminDashboard /></div>
    </>
  );
}
