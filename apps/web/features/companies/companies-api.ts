import type { CompanyProfile } from '@equora/shared';
import { api } from '@/store/api';

export interface CompanyDto {
  id: string; name: string; slug: string; description: string; logoUrl: string | null; website: string | null;
  sector: string; stage: string; assetClass?: string; ecosystem: string | null; foundedYear?: number | null; valuation: string | null; currency: string; status: string; isDemo: boolean; profile?: CompanyProfile | null; /** Projects only: where subscription money goes. */ payoutAddress?: string | null;
}
export interface Page<T> { total: number; page: number; pageSize: number; items: T[] }

export const companiesApi = api.injectEndpoints({
  endpoints: (b) => ({
    listCompanies: b.query<Page<CompanyDto>, { q?: string; sector?: string; page?: number }>({
      query: (params) => ({ url: '/companies', params }),
      providesTags: ['Companies'],
    }),
  }),
});
export const { useListCompaniesQuery } = companiesApi;
