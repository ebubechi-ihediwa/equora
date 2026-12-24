'use client';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/search-input';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { useAdminAuditQuery } from './admin-api';
import { humanAction, when } from './util';

const GROUPS = [['', 'Everything'], ['company', 'Companies'], ['offering', 'Offerings'], ['eligibility', 'Eligibility'], ['user', 'Users'], ['auth', 'Sign-ins']] as const;
const short = (id: string | null) => (id ? `${id.slice(0, 8)}…` : '');

export function AuditLog() {
  const [q, setQ] = useState(''); const [action, setAction] = useState(''); const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading, error, refetch } = useAdminAuditQuery({ q: q.trim() || undefined, action: action || undefined, take: 150 }, { pollingInterval: 15000, skipPollingIfUnfocused: true });
  if (error) return <ErrorState onRetry={refetch} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full max-w-sm"><SearchInput value={q} onChange={setQ} placeholder="Search action, person or ID" label="Search the audit log" /></div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by area">{GROUPS.map(([k, l]) => <Button key={k} size="sm" variant={action === k ? 'primary' : 'secondary'} onClick={() => setAction(k)}>{l}</Button>)}</div>
      </div>
      {isLoading ? <LoadingState /> : !data?.length ? <EmptyState title="No matching events" description="Every admin, issuer and sign-in action is recorded here." /> : (
        <div className="overflow-x-auto"><Table>
          <THead><Tr><Th /><Th>When</Th><Th>Who</Th><Th>Action</Th><Th>Subject</Th></Tr></THead>
          <TBody>{data.map((a) => (
            <Fragment key={a.id}>
              <Tr>
                <Td className="w-8">{a.metadata && Object.keys(a.metadata).length > 0 ? <button type="button" aria-label={open === a.id ? 'Hide details' : 'Show details'} aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}</button> : null}</Td>
                <Td className="whitespace-nowrap text-label text-fg-muted">{when(a.at)}</Td>
                <Td>{a.actor}</Td><Td className="font-medium">{humanAction(a.action)}</Td>
                <Td className="num text-label text-fg-muted">{a.entityType}{a.entityId ? ` · ${short(a.entityId)}` : ''}</Td>
              </Tr>
              {open === a.id && <Tr key={`${a.id}-d`}><Td /><Td colSpan={4}><pre className="num overflow-x-auto whitespace-pre-wrap py-2 text-label text-fg-tertiary">{JSON.stringify(a.metadata, null, 2)}</pre></Td></Tr>}
            </Fragment>))}</TBody>
        </Table></div>
      )}
    </div>
  );
}
