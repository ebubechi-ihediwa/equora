import { api } from '@/store/api';

export interface CatalogAsset {
  code: string; issuer: string; homeDomain: string | null; holders: number; supply: string;
  authRequired: boolean; authRevocable: boolean; clawback: boolean; explorerUrl: string; logo?: string | null;
}
export interface CatalogResult { source: 'horizon-testnet'; fetchedAt: string; items: CatalogAsset[] }

export interface CatalogCandle { t: number; open: string; high: string; low: string; close: string; volume: string; trades: number }
export interface CatalogTrade { time: string; price: string; amount: string; counterAmount: string }
export interface CatalogReference {
  source: 'coingecko'; match: 'curated' | 'domain'; fetchedAt: string; id: string; name: string; symbol: string; image: string | null; description: string | null;
  priceUsd: string | null; change24hPct: string | null; marketCapUsd: string | null; sparkline7d: number[]; homepage: string | null; url: string;
}
export interface IssuerToml {
  source: 'stellar.toml'; fetchedAt: string; domain: string; url: string; listsAsset: boolean;
  org: { name: string | null; description: string | null; url: string | null; logo: string | null; github: string | null; twitter: string | null } | null;
  currency: { name: string | null; description: string | null; image: string | null; anchorAssetType: string | null; anchorAsset: string | null; isAssetAnchored: boolean | null; conditions: string | null } | null;
}
export interface CompanyInfo {
  source: 'wikidata'; fetchedAt: string; id: string; url: string; name: string; description: string | null; website: string | null;
  foundedYear: string | null; headquarters: string | null; country: string | null; industries: string[]; employees: string | null; wikipedia: string | null;
}
export interface CatalogDetail { source: 'horizon-testnet'; fetchedAt: string; asset: CatalogAsset; quote: 'XLM'; candles: CatalogCandle[]; recent: CatalogTrade[]; reference: CatalogReference | null; issuer: IssuerToml | null; company: CompanyInfo | null }

export interface RwaAsset {
  code: string; issuer: string; name: string | null; description: string | null; image: string | null; category: string; conditions: string | null;
  domain: string; org: string | null; holders: number; supply: string; authRequired: boolean; clawback: boolean; explorerUrl: string;
}
export interface RwaResult { source: 'horizon-mainnet+stellar.toml'; fetchedAt: string; items: RwaAsset[] }

export const catalogApi = api.injectEndpoints({
  endpoints: (b) => ({ catalogAssets: b.query<CatalogResult, void>({ query: () => '/catalog/assets' }),
    rwaAssets: b.query<RwaResult, void>({ query: () => '/catalog/rwa' }),
    catalogAsset: b.query<CatalogDetail, { code: string; issuer: string }>({ query: ({ code, issuer }) => `/catalog/assets/${code}/${issuer}` }),
  }),
});
export const { useCatalogAssetsQuery, useRwaAssetsQuery,useCatalogAssetQuery } = catalogApi;
