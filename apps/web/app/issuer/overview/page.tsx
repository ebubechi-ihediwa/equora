'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { IssuerDashboard } from '@/features/issuer/dashboard';

export default function IssuerOverview() {
  return (
    <>
      <PageHeader title="Issuer workspace" description="Track your raise, your investors and your market in one place. Nothing is public until an admin approves it."
        actions={<><Button asChild variant="secondary"><Link href="/issuer/companies/new">New company</Link></Button><Button asChild><Link href="/issuer/offerings/new">New offering</Link></Button></>} />
      <div className="mt-6"><IssuerDashboard /></div>
    </>
  );
}
