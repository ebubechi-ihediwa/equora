'use client';
import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { UsersTable } from '@/features/admin/users';

export default function AdminUsersTablePage() {
  return (
    <>
      <PageHeader title="Users" description="Everyone on the platform. Suspending a user signs them out immediately." />
      <div className="mt-6"><Suspense><UsersTable /></Suspense></div>
    </>
  );
}
