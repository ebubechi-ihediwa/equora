'use client';
import { Activity } from 'lucide-react';
import { StatusBadge } from '@/components/ui/badge';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { stellarExpert } from '@/features/market/format';
import { useListTxsQuery } from '@/features/market/market-api';

const LABEL: Record<string, string> = { SUBSCRIPTION: 'Subscription', ELIGIBILITY_SYNC: 'Eligibility sync', DEMO_FAUCET: 'Demo faucet', TRADE_SETTLEMENT: 'Trade settlement', OFFERING_REGISTRATION: 'Offering registration' };

export default function ActivityPage() {
  const { data, isLoading, error, refetch } = useListTxsQuery(undefined, { pollingInterval: 8000, skipPollingIfUnfocused: true });
  return (
    <>
      <PageHeader title="Activity" description="Every blockchain transaction made for your account, with its verified status." />
      {isLoading ? <LoadingState /> : error ? <ErrorState onRetry={refetch} /> : !data?.items.length ? (
        <EmptyState icon={Activity} title="No activity yet" description="Subscriptions and demo funding appear here." />
      ) : (
        <Table>
          <THead><Tr><Th>When</Th><Th>Type</Th><Th>Status</Th><Th>Transaction</Th></Tr></THead>
          <TBody>{data.items.map((t) => (
            <Tr key={t.id}>
              <Td className="num">{new Date(t.createdAt).toLocaleString()}</Td><Td>{LABEL[t.transactionType] ?? t.transactionType}</Td><Td><StatusBadge status={t.status} /></Td>
              <Td className="num">{t.transactionHash ? <a className="text-brand hover:underline" target="_blank" rel="noreferrer" href={stellarExpert(t.transactionHash)}>{t.transactionHash.slice(0, 10)}…</a> : '—'}</Td>
            </Tr>
          ))}</TBody>
        </Table>
      )}
    </>
  );
}
