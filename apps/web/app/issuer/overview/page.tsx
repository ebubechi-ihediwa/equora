'use client';
import { PageHeader } from '@/components/shared/page-header';
import { IssuerPanel } from '@/features/market/issuer-panel';

export default function IssuerOverview() {
  return (
    <>
      <PageHeader title="Issuer workspace" description="Manage your company profile and equity offerings. Nothing is public until an admin approves it." />
      <IssuerPanel />
    </>
  );
}
