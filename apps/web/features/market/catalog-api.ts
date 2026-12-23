import { api } from '@/store/api';

export interface CatalogAsset {
  code: string; issuer: string; homeDomain: string | null; holders: number; supply: string;
  authRequired: boolean; authRevocable: boolean; clawback: boolean; explorerUrl: string;
}
export interface CatalogResult { source: 'horizon-testnet'; fetchedAt: string; items: CatalogAsset[] }

export const catalogApi = api.injectEndpoints({
  endpoints: (b) => ({ catalogAssets: b.query<CatalogResult, void>({ query: () => '/catalog/assets' }) }),
});
export const { useCatalogAssetsQuery } = catalogApi;
