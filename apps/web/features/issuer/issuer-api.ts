import { api } from '@/store/api';

export interface DashOffering {
  id: string; companyId: string; companyName: string; name: string; ticker: string; status: string; endDate: string;
  totalShares: string; availableShares: string; pricePerShare: string; target: string; sold: string; raised: string;
  investors: number; pendingSubscriptions: number; holders: number;
  market: { lastPrice: string | null; trades24h: number; volume24h: string; bestBid: string | null; bestAsk: string | null; openOrders: number };
}
export interface DashActivity { at: string; kind: 'SUBSCRIPTION' | 'TRADE'; ticker: string; text: string; amount: string }
export interface IssuerDashboard { totals: { raised: string; investors: number; holders: number; volume24h: string }; offerings: DashOffering[]; activity: DashActivity[] }
export interface InvestorRow { walletAddress: string; name: string | null; subscribed: string; invested: string; balance: string; firstAt: string | null; ownershipBps: number }
export interface IssuerUpdateRow { id: string; at: string; title?: string; recipients?: number }
export interface ChecklistItem { key: string; label: string; done: boolean }

export const issuerApi = api.injectEndpoints({
  endpoints: (b) => ({
    issuerDashboard: b.query<IssuerDashboard, void>({ query: () => '/issuer/dashboard', providesTags: ['Issuer'] }),
    offeringInvestors: b.query<InvestorRow[], string>({ query: (id) => `/issuer/offerings/${id}/investors`, providesTags: ['Issuer'] }),
    offeringUpdates: b.query<IssuerUpdateRow[], string>({ query: (id) => `/issuer/offerings/${id}/updates`, providesTags: ['Issuer'] }),
    postUpdate: b.mutation<{ recipients: number }, { id: string; title: string; message: string }>({ query: ({ id, ...body }) => ({ url: `/issuer/offerings/${id}/updates`, method: 'POST', body }), invalidatesTags: ['Issuer'] }),
    updateCompany: b.mutation<unknown, { id: string; body: Record<string, unknown> }>({ query: ({ id, body }) => ({ url: `/issuer/companies/${id}`, method: 'PATCH', body }), invalidatesTags: ['Issuer'] }),
    deleteCompany: b.mutation<unknown, string>({ query: (id) => ({ url: `/issuer/companies/${id}`, method: 'DELETE' }), invalidatesTags: ['Issuer'] }),
    updateOffering: b.mutation<unknown, { id: string; body: Record<string, unknown> }>({ query: ({ id, body }) => ({ url: `/issuer/offerings/${id}`, method: 'PATCH', body }), invalidatesTags: ['Issuer'] }),
    deleteOffering: b.mutation<unknown, string>({ query: (id) => ({ url: `/issuer/offerings/${id}`, method: 'DELETE' }), invalidatesTags: ['Issuer'] }),
  }),
});

export const {
  useIssuerDashboardQuery, useOfferingInvestorsQuery, useOfferingUpdatesQuery, usePostUpdateMutation,
  useUpdateCompanyMutation, useDeleteCompanyMutation, useUpdateOfferingMutation, useDeleteOfferingMutation,
} = issuerApi;
