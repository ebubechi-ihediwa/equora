import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { sameSite } from './site.js';
import { findCompany, type CompanyInfo } from './wikidata.js';
import { fetchIssuerToml, type IssuerToml } from './toml.js';

export interface CatalogAsset {
  code: string; issuer: string; homeDomain: string | null; holders: number; supply: string;
  authRequired: boolean; authRevocable: boolean; clawback: boolean; explorerUrl: string;
  /** The issuer's own logo from a stellar.toml that lists this asset, else the logo of the real-world token sharing this code (CoinGecko), which says nothing about this issuer. */
  logo?: string | null;
}
export interface CatalogResult { source: 'horizon-testnet'; fetchedAt: string; items: CatalogAsset[] }

const WATCHED_CODES = ['USDC', 'USDT', 'RLUSD', 'PYUSD', 'AQUA', 'EURC', 'USDY', 'TBILL', 'BENJI', 'GOLD', 'SRT'], PER_CODE = 2, MIN_HOLDERS = 3, TTL_MS = 15 * 60_000;

export interface CatalogCandle { t: number; open: string; high: string; low: string; close: string; volume: string; trades: number }
export interface CatalogTrade { time: string; price: string; amount: string; counterAmount: string }
export interface CatalogDetail { source: 'horizon-testnet'; fetchedAt: string; asset: CatalogAsset; quote: 'XLM'; candles: CatalogCandle[]; recent: CatalogTrade[]; reference: CatalogReference | null; issuer: IssuerToml | null; company: CompanyInfo | null }

export interface CatalogReference {
  source: 'coingecko'; /** curated: a vetted code-to-coin mapping. domain: same symbol and the coin's homepage is the site the issuer proved it controls. */ match: 'curated' | 'domain'; fetchedAt: string; id: string; name: string; symbol: string; image: string | null; description: string | null;
  priceUsd: string | null; change24hPct: string | null; marketCapUsd: string | null; sparkline7d: number[]; homepage: string | null; url: string;
}

/** Real-world tokens that share a code with a Testnet asset. Curated by hand: matching on the code alone would also match look-alike Testnet assets. */
const REFERENCE_IDS: Record<string, string> = { USDC: 'usd-coin', USDT: 'tether', RLUSD: 'ripple-usd', PYUSD: 'paypal-usd', AQUA: 'aquarius', EURC: 'euro-coin', USDY: 'ondo-us-dollar-yield', BENJI: 'franklin-templeton-benji', TBILL: 'openeden-tbill' };

interface HorizonAsset {
  asset_code: string; asset_issuer: string; accounts: { authorized: number }; balances: { authorized: string };
  flags: { auth_required: boolean; auth_revocable: boolean; auth_clawback_enabled: boolean }; _links: { toml: { href: string } };
}

/** Read-only catalog of real assets on Stellar Testnet, taken from Horizon. Nothing here is tradable through Equora. */
@Injectable()
export class CatalogService {
  private readonly log = new Logger(CatalogService.name);
  private cache: { at: number; value: CatalogResult } | null = null;
  private inflight: Promise<CatalogResult> | null = null;

  constructor(private readonly config: ConfigService) {}

  async list(): Promise<CatalogResult> {
    if (this.cache && Date.now() - this.cache.at < TTL_MS) return this.cache.value;
    this.inflight ??= this.load().finally(() => { this.inflight = null; });
    try { return await this.inflight; } catch (e) {
      if (this.cache) return this.cache.value; // stale beats empty; fetchedAt tells the truth
      throw e;
    }
  }

  private async load(): Promise<CatalogResult> {
    const base = String(this.config.get('HORIZON_URL'));
    // Testnet is permissionless: anyone can issue an asset called "USDC". We look up well-known codes and rank issuers by holders.
    const perCode = await Promise.all(WATCHED_CODES.map(async (code) => {
      const res = await fetch(`${base}/assets?asset_code=${code}&limit=200`, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`Horizon /assets returned ${res.status}`);
      const body = (await res.json()) as { _embedded: { records: HorizonAsset[] } };
      return body._embedded.records.filter((a) => a.asset_code === code && a.accounts.authorized >= MIN_HOLDERS).sort((x, y) => y.accounts.authorized - x.accounts.authorized).slice(0, PER_CODE);
    }));
    const all = perCode.flat();
    const items = all
      .sort((a, b) => b.accounts.authorized - a.accounts.authorized)
      .map<CatalogAsset>((a) => {
        let homeDomain: string | null = null;
        try { homeDomain = a._links.toml.href ? new URL(a._links.toml.href).hostname : null; } catch { homeDomain = null; }
        return {
          code: a.asset_code, issuer: a.asset_issuer, homeDomain, holders: a.accounts.authorized, supply: a.balances.authorized,
          authRequired: a.flags.auth_required, authRevocable: a.flags.auth_revocable, clawback: a.flags.auth_clawback_enabled,
          explorerUrl: `https://stellar.expert/explorer/testnet/asset/${a.asset_code}-${a.asset_issuer}`,
        };
      });
    const [logos, tomls] = await Promise.all([this.logos(), Promise.all(items.map((it) => this.issuerToml(it.code, it.issuer, it.homeDomain)))]);
    // The issuer's own token or organisation logo wins, but only when its stellar.toml lists this exact asset: a file that merely exists proves nothing. CoinGecko is the fallback.
    items.forEach((it, i) => { const t = tomls[i]; it.logo = (t?.listsAsset ? (t.currency?.image ?? t.org?.logo) : null) ?? logos.get(it.code.toUpperCase()) ?? null; });
    const value: CatalogResult = { source: 'horizon-testnet', fetchedAt: new Date().toISOString(), items };
    this.cache = { at: Date.now(), value };
    this.log.log(`Catalog refreshed: ${items.length} assets`);
    return value;
  }

  private readonly details = new Map<string, { at: number; value: CatalogDetail }>();

  private toAsset(a: HorizonAsset): CatalogAsset {
    let homeDomain: string | null = null;
    try { homeDomain = a._links.toml.href ? new URL(a._links.toml.href).hostname : null; } catch { homeDomain = null; }
    return {
      code: a.asset_code, issuer: a.asset_issuer, homeDomain, holders: a.accounts.authorized, supply: a.balances.authorized,
      authRequired: a.flags.auth_required, authRevocable: a.flags.auth_revocable, clawback: a.flags.auth_clawback_enabled,
      explorerUrl: `https://stellar.expert/explorer/testnet/asset/${a.asset_code}-${a.asset_issuer}`,
    };
  }

  /** One asset plus its real XLM trade history (daily candles, last 180 days, and the latest trades). Code and issuer are validated by the controller. */
  async detail(code: string, issuer: string): Promise<CatalogDetail> {
    const key = `${code}-${issuer}`;
    const hit = this.details.get(key);
    if (hit && Date.now() - hit.at < 2 * 60_000) return hit.value;
    const base = String(this.config.get('HORIZON_URL'));
    const get = async <T>(path: string, emptyOn404?: T): Promise<T> => {
      const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(10_000) });
      if (res.status === 404 && emptyOn404 !== undefined) return emptyOn404; // Horizon answers 404 for an asset that has never traded
      if (!res.ok) throw new Error(`Horizon returned ${res.status}`);
      return (await res.json()) as T;
    };
    const assets = await get<{ _embedded: { records: HorizonAsset[] } }>(`/assets?asset_code=${code}&asset_issuer=${issuer}&limit=1`);
    const rec = assets._embedded.records[0];
    if (!rec) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Asset not found on Stellar Testnet.' });
    const pair = `base_asset_type=${code.length <= 4 ? 'credit_alphanum4' : 'credit_alphanum12'}&base_asset_code=${code}&base_asset_issuer=${issuer}&counter_asset_type=native`;
    const end = Date.now();
    const [agg, trades] = await Promise.all([
      get<{ _embedded: { records: { timestamp: string; trade_count: number | string; base_volume: string; open: string; high: string; low: string; close: string }[] } }>(
        `/trade_aggregations?${pair}&start_time=${end - 180 * 86_400_000}&end_time=${end}&resolution=86400000&limit=200&order=asc`, { _embedded: { records: [] } }),
      get<{ _embedded: { records: { ledger_close_time: string; base_amount: string; counter_amount: string; price: { n: string; d: string } }[] } }>(`/trades?${pair}&limit=10&order=desc`, { _embedded: { records: [] } }),
    ]);
    const homeDomain = this.toAsset(rec).homeDomain;
    const issuerInfo = await this.issuerToml(code, issuer, homeDomain);
    const verified = issuerInfo?.listsAsset ? homeDomain : null;
    const [reference, company] = await Promise.all([this.reference(code, verified), this.company(verified, issuerInfo?.org?.url ?? null)]);
    const value: CatalogDetail = {
      source: 'horizon-testnet', fetchedAt: new Date().toISOString(), asset: this.toAsset(rec), quote: 'XLM',
      candles: agg._embedded.records.map((c) => ({ t: Number(c.timestamp), open: c.open, high: c.high, low: c.low, close: c.close, volume: c.base_volume, trades: Number(c.trade_count) })),
      recent: trades._embedded.records.map((t) => ({ time: t.ledger_close_time, price: (Number(t.price.n) / Number(t.price.d)).toPrecision(7), amount: t.base_amount, counterAmount: t.counter_amount })),
      reference, issuer: issuerInfo, company,
    };
    this.details.set(key, { at: Date.now(), value });
    if (this.details.size > 200) this.details.delete(this.details.keys().next().value as string);
    return value;
  }

  private readonly tomls = new Map<string, { at: number; value: IssuerToml | null }>();

  /** The issuer's own stellar.toml, or null when there is no home domain, the file is missing or unsafe, or the host is down. Fail-soft: it only adds detail. */
  private async issuerToml(code: string, issuer: string, homeDomain: string | null): Promise<IssuerToml | null> {
    if (!homeDomain) return null;
    const key = `${code}-${issuer}`, hit = this.tomls.get(key);
    if (hit && Date.now() - hit.at < 30 * 60_000) return hit.value;
    let value: IssuerToml | null = null;
    try { value = await fetchIssuerToml(homeDomain, code, issuer); } catch (e) { this.log.warn(`stellar.toml unavailable for ${homeDomain}: ${(e as Error).message}`); }
    this.tomls.set(key, { at: Date.now(), value });
    if (this.tomls.size > 200) this.tomls.delete(this.tomls.keys().next().value as string);
    return value;
  }

  /** One CoinGecko call for every mapped code. Fail-soft: no logos is a normal state. */
  private async logos(): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    const key = this.config.get('COINGECKO_API_KEY');
    try {
      const ids = Object.values(REFERENCE_IDS).join(',');
      const res = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}`, { headers: key ? { 'x-cg-demo-api-key': key } : {}, signal: AbortSignal.timeout(8_000) });
      if (!res.ok) throw new Error(`CoinGecko returned ${res.status}`);
      const rows = (await res.json()) as { id: string; image?: string }[];
      for (const [code, id] of Object.entries(REFERENCE_IDS)) { const img = rows.find((r) => r.id === id)?.image; if (img) out.set(code, img); }
    } catch (e) { this.log.warn(`CoinGecko logos unavailable: ${(e as Error).message}`); }
    return out;
  }

  private readonly companies = new Map<string, { at: number; value: CompanyInfo | null }>();

  /** Wikidata facts for the company behind a domain the issuer proved it controls. Null when unproven, ambiguous, unknown or unavailable. */
  private async company(verifiedDomain: string | null, orgUrl: string | null): Promise<CompanyInfo | null> {
    if (!verifiedDomain) return null;
    const hit = this.companies.get(verifiedDomain);
    if (hit && Date.now() - hit.at < 24 * 3_600_000) return hit.value;
    const hosts = [verifiedDomain];
    try { const h = orgUrl ? new URL(orgUrl).hostname : null; if (h && sameSite(orgUrl, verifiedDomain)) hosts.push(h); } catch { /* ignore a malformed org URL */ }
    let value: CompanyInfo | null;
    try { value = await findCompany(hosts); } catch (e) { this.log.warn(`Wikidata lookup failed for ${verifiedDomain}: ${(e as Error).message}`); return hit?.value ?? null; }
    this.companies.set(verifiedDomain, { at: Date.now(), value });
    if (this.companies.size > 200) this.companies.delete(this.companies.keys().next().value as string);
    return value;
  }

  private readonly refs = new Map<string, { at: number; value: CatalogReference | null }>();

  /** One CoinGecko coin by id, cached. Null when the call fails and nothing stale is held. */
  private async coin(id: string, match: CatalogReference['match']): Promise<CatalogReference | null> {
    const hit = this.refs.get(id);
    if (hit && Date.now() - hit.at < 10 * 60_000) return hit.value;
    try {
      const res = await fetch(`https://api.coingecko.com/api/v3/coins/${id}?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=true`, { headers: this.cgHeaders(), signal: AbortSignal.timeout(8_000) });
      if (!res.ok) throw new Error(`CoinGecko returned ${res.status}`);
      const j = (await res.json()) as {
        id: string; name: string; symbol: string; image?: { small?: string }; description?: { en?: string }; links?: { homepage?: string[] };
        market_data?: { current_price?: { usd?: number }; price_change_percentage_24h?: number; market_cap?: { usd?: number }; sparkline_7d?: { price?: number[] } };
      };
      const md = j.market_data;
      const value: CatalogReference = {
        source: 'coingecko', match, fetchedAt: new Date().toISOString(), id: j.id, name: j.name, symbol: j.symbol.toUpperCase(), image: j.image?.small ?? null,
        description: (j.description?.en ?? '').replace(/<[^>]+>/g, '').trim().slice(0, 600) || null,
        priceUsd: md?.current_price?.usd != null ? String(md.current_price.usd) : null,
        change24hPct: md?.price_change_percentage_24h != null ? md.price_change_percentage_24h.toFixed(2) : null,
        marketCapUsd: md?.market_cap?.usd != null ? String(Math.round(md.market_cap.usd)) : null,
        sparkline7d: (md?.sparkline_7d?.price ?? []).filter((_, i, a) => i % Math.ceil(a.length / 56 || 1) === 0).map((n) => Number(n.toPrecision(6))),
        homepage: j.links?.homepage?.[0] || null, url: `https://www.coingecko.com/en/coins/${j.id}`,
      };
      this.refs.set(id, { at: Date.now(), value });
      return value;
    } catch (e) {
      this.log.warn(`CoinGecko lookup failed for ${id}: ${(e as Error).message}`);
      return hit?.value ?? null; // stale beats nothing; fetchedAt tells the truth
    }
  }

  private cgHeaders(): Record<string, string> {
    const key = this.config.get('COINGECKO_API_KEY');
    return key ? { 'x-cg-demo-api-key': key } : {};
  }

  private readonly matches = new Map<string, { at: number; value: CatalogReference | null }>();

  /**
   * CoinGecko data for the real token behind a code. A hand-vetted mapping wins. Otherwise, only when the issuer proved its home domain
   * (its stellar.toml lists this asset, passed as `verifiedDomain`), we accept a coin with the same symbol whose CoinGecko homepage is the same site.
   * Null when neither applies or CoinGecko is unavailable.
   */
  async reference(code: string, verifiedDomain: string | null = null): Promise<CatalogReference | null> {
    const id = REFERENCE_IDS[code.toUpperCase()];
    if (id) return this.coin(id, 'curated');
    if (!verifiedDomain) return null;
    const key = `${code.toUpperCase()}@${verifiedDomain}`, hit = this.matches.get(key);
    if (hit && Date.now() - hit.at < 60 * 60_000) return hit.value;
    let value: CatalogReference | null = null;
    try {
      const res = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(code)}`, { headers: this.cgHeaders(), signal: AbortSignal.timeout(8_000) });
      if (!res.ok) throw new Error(`CoinGecko search returned ${res.status}`);
      const { coins = [] } = (await res.json()) as { coins?: { id: string; symbol: string }[] };
      for (const c of coins.filter((x) => x.symbol.toUpperCase() === code.toUpperCase()).slice(0, 3)) {
        const ref = await this.coin(c.id, 'domain');
        if (ref && sameSite(ref.homepage, verifiedDomain)) { value = { ...ref, match: 'domain' }; break; }
      }
    } catch (e) {
      this.log.warn(`CoinGecko search failed for ${code}: ${(e as Error).message}`);
      return hit?.value ?? null; // a failed lookup is not cached as "no match"
    }
    this.matches.set(key, { at: Date.now(), value });
    if (this.matches.size > 200) this.matches.delete(this.matches.keys().next().value as string);
    return value;
  }
}
