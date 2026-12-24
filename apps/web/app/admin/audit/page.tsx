'use client';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AuditLog } from '@/features/admin/audit';

export default function AdminAuditLogPage() {
  return (
    <>
      <PageHeader title="Audit log" description="A record of every admin, issuer and sign-in action." />
      <div className="mt-6"><Suspense><AuditLog /></Suspense></div>
    </>
  );
}
