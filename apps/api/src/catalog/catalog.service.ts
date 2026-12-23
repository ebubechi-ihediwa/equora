import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface CatalogAsset {
  code: string; issuer: string; homeDomain: string | null; holders: number; supply: string;
  authRequired: boolean; authRevocable: boolean; clawback: boolean; explorerUrl: string;
}
export interface CatalogResult { source: 'horizon-testnet'; fetchedAt: string; items: CatalogAsset[] }

const WATCHED_CODES = ['USDC', 'EURC', 'USDY', 'TBILL', 'BENJI', 'GOLD', 'SRT'], PER_CODE = 2, MIN_HOLDERS = 3, TTL_MS = 15 * 60_000;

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
    const value: CatalogResult = { source: 'horizon-testnet', fetchedAt: new Date().toISOString(), items };
    this.cache = { at: Date.now(), value };
    this.log.log(`Catalog refreshed: ${items.length} assets`);
    return value;
  }
}
