import { link, str } from './toml.js';

/** Issuers whose stellar.toml we read for real-world assets on Stellar mainnet. Add a domain to widen coverage; the checks in `rwaEntries` and the service still apply. */
export const RWA_DOMAINS = ['etherfuse.com', 'ondo.finance', 'circle.com', 'mykobo.co', 'www.franklintempleton.com', 'mintx.co'];

/** SEP-1 `anchor_asset_type`, shown as the issuer declared it. */
const CATEGORIES: Record<string, string> = {
  fiat: 'Fiat', crypto: 'Crypto', nft: 'NFT', stock: 'Stock', bond: 'Bond', commodity: 'Commodity', realestate: 'Real estate', other: 'Other',
};
export const categoryOf = (v: unknown): string => CATEGORIES[String(v ?? '').toLowerCase()] ?? 'Other';

export interface RwaEntry { code: string; issuer: string; name: string | null; description: string | null; image: string | null; category: string; conditions: string | null }

/** Currencies a stellar.toml declares for assets that can exist on Stellar: a valid code and issuer, and not marked dead or test. */
export function rwaEntries(doc: Record<string, unknown>): RwaEntry[] {
  const list = Array.isArray(doc.CURRENCIES) ? (doc.CURRENCIES as Record<string, unknown>[]) : [];
  const out: RwaEntry[] = [];
  for (const c of list) {
    const code = typeof c.code === 'string' ? c.code : '', issuer = typeof c.issuer === 'string' ? c.issuer : '';
    if (!/^[A-Za-z0-9]{1,12}$/.test(code) || !/^G[A-Z2-7]{55}$/.test(issuer)) continue;
    if (c.status === 'dead' || c.status === 'test') continue;
    out.push({ code, issuer, name: str(c.name, 100), description: str(c.desc), image: link(c.image), category: categoryOf(c.anchor_asset_type), conditions: str(c.conditions) });
  }
  return out;
}
