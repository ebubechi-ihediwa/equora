import { api } from '@/store/api';
import type { CompanyDto, Page } from '../companies/companies-api';

/** All money values arrive as decimal strings of base units (never floats). Convert with BigInt + @equora/shared. */
export interface OfferingDto {
  id: string; companyId: string; name: string; ticker: string; shareClass: string; totalShares: string; availableShares: string; pricePerShare: string;
  offeringTarget: string; equityBps: number; minimumSubscription: string | null; maximumSubscription: string | null; startDate: string; endDate: string;
  eligibilityNotes: string | null; oracleSymbol?: string | null; oracleDivisor?: string | null; status: string; reviewNote: string | null; tokenContractId: string | null; offeringContractId: string | null;
  company: CompanyDto;
}
export interface CompanyDetail extends CompanyDto { offerings: OfferingDto[]; reviewNote?: string | null }
export interface TxDto {
  id: string; transactionHash: string | null; contractId: string | null; transactionType: string; status: string; ledger: number | null;
  errorCode: string | null; errorMessage: string | null; submittedAt: string | null; confirmedAt: string | null; createdAt: string; expiresAt: string | null; explorerUrl?: string | null;
}
export interface SubscriptionPrep {
  subscriptionId: string; quantity: string; unitPrice: string; totalAmount: string; status: string;
  transaction: { id: string; status: string; expiresAt: string | null; xdr: string | null; passkey?: { entryXdr: string; validUntil: number } | null; networkPassphrase: string } | null;
}
export interface EligibilityDto { id: string; walletAddress: string; eligibilityStatus: string; reason: string | null; onChainSyncedAt: string | null; user?: { email: string; displayName: string } }
export interface PortfolioDto {
  source: 'chain'; disclosure: string; paymentDecimals: number;
  funds: { walletAddress: string; dusd: string }[];
  holdings: { walletAddress: string; tokenContractId: string; offeringId: string; ticker: string; company: { name: string; slug: string; assetClass?: string }; balance: string; referencePrice: string; referenceValue: string }[];
}
type ReviewBody = { id: string; decision: 'APPROVE' | 'REJECT'; note?: string };

export const marketApi = api.injectEndpoints({
  endpoints: (b) => ({
    listOfferings: b.query<Page<OfferingDto>, void>({ query: () => ({ url: '/offerings', params: { pageSize: 50 } }), providesTags: ['Offerings'] }),
    getOffering: b.query<OfferingDto, string>({ query: (id) => `/offerings/${id}`, providesTags: ['Offerings'] }),
    getCompany: b.query<CompanyDetail, string>({ query: (slug) => `/companies/${slug}`, providesTags: ['Companies'] }),
    myEligibility: b.query<EligibilityDto[], void>({ query: () => '/investors/eligibility', providesTags: ['Eligibility'] }),
    requestEligibility: b.mutation<EligibilityDto, { walletAddress: string }>({
      query: (body) => ({ url: '/investors/eligibility', method: 'POST', body }), invalidatesTags: ['Eligibility'],
      // Optimistic: the request shows as awaiting approval at once; the refetch swaps in the real record.
      async onQueryStarted({ walletAddress }, { dispatch, queryFulfilled }) {
        const undo = dispatch(marketApi.util.updateQueryData('myEligibility', undefined, (list) => {
          if (!list.some((e) => e.walletAddress === walletAddress)) list.push({ id: `pending-${walletAddress}`, walletAddress, eligibilityStatus: 'PENDING', reason: null, onChainSyncedAt: null });
        }));
        queryFulfilled.catch(undo.undo);
      },
    }),
    faucet: b.mutation<{ amount: string; transactionHash: string; disclosure: string }, void>({ query: () => ({ url: '/demo/faucet', method: 'POST' }), invalidatesTags: ['Portfolio', 'Txs'] }),
    portfolio: b.query<PortfolioDto, void>({ query: () => '/portfolio', providesTags: ['Portfolio'] }),
    subscribe: b.mutation<SubscriptionPrep, { offeringId: string; walletAddress: string; shares: string; idempotencyKey: string }>({
      query: ({ offeringId, ...body }) => ({ url: `/offerings/${offeringId}/subscriptions`, method: 'POST', body }),
    }),
    submitSigned: b.mutation<{ id: string; status: string; transactionHash: string }, { id: string; signedXdr: string }>({
      query: ({ id, signedXdr }) => ({ url: `/transactions/${id}/submit`, method: 'POST', body: { signedXdr } }),
      // Optimistic: once the wallet has signed, the transaction shows as submitted straight away. Balances are never changed here;
      // they only move when the ledger confirms.
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const one = dispatch(marketApi.util.updateQueryData('getTx', id, (t) => { t.status = 'SUBMITTED'; }));
        const all = dispatch(marketApi.util.updateQueryData('listTxs', undefined, (page) => { const t = page.items.find((x) => x.id === id); if (t) t.status = 'SUBMITTED'; }));
        queryFulfilled.catch(() => { one.undo(); all.undo(); });
      },
    }),
    getTx: b.query<TxDto, string>({ query: (id) => `/transactions/${id}`, providesTags: ['Txs'] }),
    listTxs: b.query<Page<TxDto>, void>({ query: () => ({ url: '/transactions', params: { pageSize: 50 } }), providesTags: ['Txs'] }),

    issuerCompanies: b.query<(CompanyDetail)[], void>({ query: () => '/issuer/companies', providesTags: ['Issuer'] }),
    issuerOfferings: b.query<OfferingDto[], void>({ query: () => '/issuer/offerings', providesTags: ['Issuer'] }),
    createCompany: b.mutation<CompanyDto, Record<string, unknown>>({ query: (body) => ({ url: '/issuer/companies', method: 'POST', body }), invalidatesTags: ['Issuer'] }),
    submitCompany: b.mutation<CompanyDto, string>({ query: (id) => ({ url: `/issuer/companies/${id}/submit`, method: 'POST' }), invalidatesTags: ['Issuer'] }),
    createOffering: b.mutation<OfferingDto, Record<string, unknown>>({ query: (body) => ({ url: '/issuer/offerings', method: 'POST', body }), invalidatesTags: ['Issuer'] }),
    submitOffering: b.mutation<OfferingDto, string>({ query: (id) => ({ url: `/issuer/offerings/${id}/submit`, method: 'POST' }), invalidatesTags: ['Issuer'] }),

    adminCompanies: b.query<CompanyDto[], string | void>({ query: (status) => ({ url: '/admin/companies', params: status ? { status } : undefined }), providesTags: ['Admin'] }),
    adminOfferings: b.query<OfferingDto[], string | void>({ query: (status) => ({ url: '/admin/offerings', params: status ? { status } : undefined }), providesTags: ['Admin'] }),
    adminEligibility: b.query<EligibilityDto[], string | void>({ query: (status) => ({ url: '/admin/eligibility', params: status ? { status } : undefined }), providesTags: ['Admin'] }),
    reviewCompany: b.mutation<CompanyDto, ReviewBody>({ query: ({ id, ...body }) => ({ url: `/admin/companies/${id}/review`, method: 'POST', body }), invalidatesTags: ['Admin', 'Companies'],
      // Optimistic: the reviewed company leaves the pending list at once; rolled back if the server refuses.
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const undo = dispatch(marketApi.util.updateQueryData('adminCompanies', 'PENDING_REVIEW', (list) => list.filter((c) => c.id !== id)));
        queryFulfilled.catch(undo.undo);
      },
    }),
    reviewOffering: b.mutation<OfferingDto, ReviewBody>({ query: ({ id, ...body }) => ({ url: `/admin/offerings/${id}/review`, method: 'POST', body }), invalidatesTags: ['Admin'],
      async onQueryStarted({ id, decision }, { dispatch, queryFulfilled }) {
        const undo = dispatch(marketApi.util.updateQueryData('adminOfferings', undefined, (list) => { const o = list.find((x) => x.id === id); if (o) o.status = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED'; }));
        queryFulfilled.catch(undo.undo);
      },
    }),
    deployOffering: b.mutation<{ started: boolean; running: boolean }, string>({ query: (id) => ({ url: `/admin/offerings/${id}/deploy`, method: 'POST' }) }),
    activateOffering: b.mutation<OfferingDto, { id: string; tokenContractId: string; offeringContractId: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/offerings/${id}/activate`, method: 'POST', body }), invalidatesTags: ['Admin', 'Offerings'],
    }),
    reviewEligibility: b.mutation<EligibilityDto & { onChainSynced: boolean }, { id: string; decision: 'APPROVE' | 'REJECT' | 'SUSPEND'; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/eligibility/${id}/review`, method: 'POST', body }), invalidatesTags: ['Admin', 'Eligibility'],
      // Approval also syncs the on-chain allowlist, which takes seconds; the row shows its new status immediately.
      async onQueryStarted({ id, decision }, { dispatch, queryFulfilled }) {
        const status = decision === 'APPROVE' ? 'APPROVED' : decision === 'REJECT' ? 'REJECTED' : 'SUSPENDED';
        const undo = dispatch(marketApi.util.updateQueryData('adminEligibility', undefined, (list) => { const e = list.find((x) => x.id === id); if (e) e.eligibilityStatus = status; }));
        queryFulfilled.catch(undo.undo);
      },
    }),
  }),
});

export const {
  useListOfferingsQuery, useGetOfferingQuery, useGetCompanyQuery, useMyEligibilityQuery, useRequestEligibilityMutation, useFaucetMutation, usePortfolioQuery,
  useSubscribeMutation, useSubmitSignedMutation, useGetTxQuery, useListTxsQuery,
  useIssuerCompaniesQuery, useIssuerOfferingsQuery, useCreateCompanyMutation, useSubmitCompanyMutation, useCreateOfferingMutation, useSubmitOfferingMutation,
  useAdminCompaniesQuery, useAdminOfferingsQuery, useAdminEligibilityQuery, useReviewCompanyMutation, useReviewOfferingMutation, useActivateOfferingMutation, useDeployOfferingMutation, useReviewEligibilityMutation,
} = marketApi;
