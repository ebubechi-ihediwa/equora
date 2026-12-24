import { api } from '@/store/api';

export interface QueueItem { kind: 'COMPANY' | 'OFFERING' | 'ELIGIBILITY'; id: string; label: string; since: string }
export interface AdminDashboard {
  queue: { companies: number; offerings: number; eligibility: number; awaitingDeploy: number; oldest: QueueItem[] };
  platform: { users: number; suspended: number; openOfferings: number; byRole: Record<string, number>; subscriptionsConfirmed: number; raised: string; trades24h: number; volume24h: string; failedTrades24h: number; deployFailures7d: number };
  activity: { id: string; at: string; action: string; entityType: string; entityId: string | null; actor: string }[];
}
export interface AdminUser { id: string; email: string; displayName: string; status: 'ACTIVE' | 'SUSPENDED'; createdAt: string; roles: string[]; wallets: number; verifiedWallets: number; companies: string[]; eligibility: Record<string, number> }
export interface AuditRow { id: string; at: string; action: string; entityType: string; entityId: string | null; metadata: Record<string, unknown> | null; actor: string; actorEmail: string | null }
export interface SystemStatus {
  network: string; rpc: { ok: boolean; latestLedger?: number; error?: string }; signer: { address: string | null; exists: boolean | null }; autoDeploy: boolean;
  contracts: { paymentAsset: string | null; exchange: string | null }; pushEnabled: boolean; rpcUrl: string;
  indexer: { enabled: boolean; lastRunAt: string | null; lastError: string | null; tokens: number; eventsSeen: number; holdingsUpdated: number; latestLedger: number };
  oracle: { contractId: string | null; bandsEnabled: boolean };
}

export const adminApi = api.injectEndpoints({
  endpoints: (b) => ({
    adminDashboard: b.query<AdminDashboard, void>({ query: () => '/admin/dashboard', providesTags: ['Admin'] }),
    adminUsers: b.query<AdminUser[], { q?: string; role?: string }>({ query: (params) => ({ url: '/admin/users', params }), providesTags: ['Admin'] }),
    setUserStatus: b.mutation<unknown, { id: string; status: 'ACTIVE' | 'SUSPENDED'; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/users/${id}/status`, method: 'POST', body }), invalidatesTags: ['Admin'],
      async onQueryStarted({ id, status }, { dispatch, queryFulfilled, getState }) {
        // Patch every cached users list so the row flips instantly; undone if the server refuses.
        const entries = adminApi.util.selectInvalidatedBy(getState() as never, [{ type: 'Admin' }]).filter((e) => e.endpointName === 'adminUsers');
        const undo = entries.map((e) => dispatch(adminApi.util.updateQueryData('adminUsers', e.originalArgs as never, (list) => { const u = list.find((x) => x.id === id); if (u) u.status = status; })));
        queryFulfilled.catch(() => undo.forEach((p) => p.undo()));
      },
    }),
    adminAudit: b.query<AuditRow[], { q?: string; action?: string; take?: number }>({ query: (params) => ({ url: '/admin/audit', params }), providesTags: ['Admin'] }),
    adminSystem: b.query<SystemStatus, void>({ query: () => '/admin/system', providesTags: ['Admin'] }),
    setOracle: b.mutation<unknown, { id: string; symbol: string; divisor?: string }>({ query: ({ id, ...body }) => ({ url: `/admin/offerings/${id}/oracle`, method: 'POST', body }), invalidatesTags: ['Admin', 'Orders'] }),
    pauseOffering: b.mutation<unknown, { id: string; paused: boolean }>({ query: ({ id, paused }) => ({ url: `/admin/offerings/${id}/pause`, method: 'POST', body: { paused } }), invalidatesTags: ['Admin', 'Offerings'] }),
  }),
});

export const { useAdminDashboardQuery, useAdminUsersQuery, useSetUserStatusMutation, useAdminAuditQuery, useAdminSystemQuery, usePauseOfferingMutation, useSetOracleMutation } = adminApi;
