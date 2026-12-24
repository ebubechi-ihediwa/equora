'use client';
import { ShieldAlert, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { SearchInput } from '@/components/ui/search-input';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { useAdminUsersQuery, useSetUserStatusMutation, type AdminUser } from './admin-api';
import { ago, errMsg } from './util';

const ROLES = [['', 'All'], ['INVESTOR', 'Investors'], ['ISSUER', 'Issuers'], ['ADMIN', 'Admins']] as const;

export function UsersTable() {
  const [q, setQ] = useState(''); const [role, setRole] = useState('');
  const { data, isLoading, error, refetch } = useAdminUsersQuery({ q: q.trim() || undefined, role: role || undefined });
  const [setStatus, { isLoading: saving }] = useSetUserStatusMutation();
  const [target, setTarget] = useState<AdminUser | null>(null); const [reason, setReason] = useState('');
  if (error) return <ErrorState onRetry={refetch} />;
  const act = (u: AdminUser, status: 'ACTIVE' | 'SUSPENDED') => setStatus({ id: u.id, status, reason: reason.trim() || undefined }).unwrap().then(() => { toast.success(status === 'SUSPENDED' ? `${u.displayName} suspended and signed out` : `${u.displayName} reactivated`); setTarget(null); setReason(''); }).catch((e) => toast.error(errMsg(e)));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full max-w-sm"><SearchInput value={q} onChange={setQ} placeholder="Search name or email" label="Search users" /></div>
        <div className="flex gap-2" role="group" aria-label="Filter by role">{ROLES.map(([k, l]) => <Button key={k} size="sm" variant={role === k ? 'primary' : 'secondary'} onClick={() => setRole(k)}>{l}</Button>)}</div>
      </div>
      {isLoading ? <LoadingState /> : !data?.length ? <EmptyState title="No users found" description="Try a different search or role." /> : (
        <div className="overflow-x-auto"><Table>
          <THead><Tr><Th>User</Th><Th>Roles</Th><Th numeric>Wallets</Th><Th>Eligibility</Th><Th>Joined</Th><Th>Status</Th><Th><span className="sr-only">Actions</span></Th></Tr></THead>
          <TBody>{data.map((u) => (
            <Tr key={u.id}>
              <Td><span className="font-medium">{u.displayName}</span><span className="block text-label text-fg-muted">{u.email}</span>{u.companies.length > 0 && <span className="block text-label text-fg-tertiary">{u.companies.join(', ')}</span>}</Td>
              <Td><div className="flex flex-wrap gap-1">{u.roles.map((r) => <Badge key={r} tone={r === 'ADMIN' ? 'brand' : undefined}>{r.toLowerCase()}</Badge>)}</div></Td>
              <Td numeric>{u.verifiedWallets}/{u.wallets}</Td>
              <Td className="text-label">{Object.entries(u.eligibility).map(([k, n]) => `${n} ${k.toLowerCase()}`).join(', ') || '—'}</Td>
              <Td className="text-label text-fg-muted">{ago(u.createdAt)}</Td>
              <Td>{u.status === 'ACTIVE' ? <Badge tone="success">Active</Badge> : <Badge tone="warning">Suspended</Badge>}</Td>
              <Td>{u.roles.includes('ADMIN') ? null : u.status === 'ACTIVE' ? <Button size="sm" variant="ghost" onClick={() => setTarget(u)}><ShieldAlert aria-hidden /> Suspend</Button> : <Button size="sm" variant="secondary" onClick={() => void act(u, 'ACTIVE')}><UserCheck aria-hidden /> Reactivate</Button>}</Td>
            </Tr>))}</TBody>
        </Table></div>
      )}
      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Suspend {target?.displayName}?</DialogTitle><DialogDescription>They are signed out immediately and cannot sign in until reactivated. Their on-chain holdings are not touched.</DialogDescription></DialogHeader>
          <Field id="su-reason" label="Reason (kept in the audit log)"><Input id="su-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} /></Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button variant="danger" loading={saving} onClick={() => target && void act(target, 'SUSPENDED')}>Suspend user</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
