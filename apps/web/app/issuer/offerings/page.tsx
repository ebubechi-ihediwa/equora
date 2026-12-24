'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { OfferingList } from '@/features/issuer/offering-list';

export default function IssuerOfferings() {
  return (
    <>
      <PageHeader title="Offerings" description="Every equity offering, its progress and its status." actions={<Button asChild><Link href="/issuer/offerings/new">New offering</Link></Button>} />
      <div className="mt-6"><OfferingList /></div>
    </>
  );
}
