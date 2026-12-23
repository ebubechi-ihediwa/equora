import { Injectable, Logger } from '@nestjs/common';
import { RWA_DOMAINS, rwaEntries, type RwaEntry } from './rwa.js';
import { sameSite } from './site.js';
import { fetchTomlDoc, str } from './toml.js';

const HORIZON_MAINNET = 'https://horizon.stellar.org', TTL_MS = 30 * 60_000, MAX_ASSETS = 60;

export interface RwaAsset extends RwaEntry {
  domain: string; org: string | null; holders: number; supply: string; authRequired: boolean; clawback: boolean; explorerUrl: string;
}
export interface RwaResult { source: 'horizon-mainnet+stellar.toml'; fetchedAt: string; items: RwaAsset[] }

interface HorizonAsset { accounts: { authorized: number }; balances: { authorized: string }; flags: { auth_required: boolean; auth_clawback_enabled: boolean }; _links: { toml: { href: string } } }

/**
 * Real-world assets on Stellar mainnet, from issuers we list by domain. An asset appears only when both sides agree:
 * the issuer's stellar.toml names the asset, and the issuer account on the ledger points its home domain back at that site.
 * Anyone can write any stellar.toml or set any home domain, so one side alone proves nothing. Read-only; nothing here trades through Equora.
 */
@Injectable()
export class RwaService {
  private readonly log = new Logger(RwaService.name);
  private cache: { at: number; value: RwaResult } | null = null;
  private inflight: Promise<RwaResult> | null = null;

  async list(): Promise<RwaResult> {
    if (this.cache && Date.now() - this.cache.at < TTL_MS) return this.cache.value;
    this.inflight ??= this.load().finally(() => { this.inflight = null; });
    try { return await this.inflight; } catch (e) {
      if (this.cache) return this.cache.value;
      throw e;
    }
  }

  private async load(): Promise<RwaResult> {
    const perDomain = await Promise.all(RWA_DOMAINS.map(async (domain) => {
      try {
        const t = await fetchTomlDoc(domain);
        if (!t) return [];
        const d = t.doc.DOCUMENTATION as Record<string, unknown> | undefined;
        const org = str(d?.ORG_DBA) ?? str(d?.ORG_NAME);
        return rwaEntries(t.doc).map((e) => ({ ...e, domain, org }));
      } catch (e) { this.log.warn(`RWA stellar.toml unavailable for ${domain}: ${(e as Error).message}`); return []; }
    }));
    const declared = perDomain.flat().slice(0, MAX_ASSETS);
    const checked = await Promise.all(declared.map(async (e): Promise<RwaAsset | null> => {
      try {
        const res = await fetch(`${HORIZON_MAINNET}/assets?asset_code=${e.code}&asset_issuer=${e.issuer}&limit=1`, { signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(`Horizon returned ${res.status}`);
        const rec = ((await res.json()) as { _embedded: { records: HorizonAsset[] } })._embedded.records[0];
        if (!rec) return null; // declared in the file but never issued on the ledger
        let homeDomain: string | null = null;
        try { homeDomain = rec._links.toml.href ? new URL(rec._links.toml.href).hostname : null; } catch { homeDomain = null; }
        if (!homeDomain || !sameSite(`https://${homeDomain}`, e.domain)) return null; // the ledger side does not point back at this domain
        return { ...e, holders: rec.accounts.authorized, supply: rec.balances.authorized, authRequired: rec.flags.auth_required, clawback: rec.flags.auth_clawback_enabled,
          explorerUrl: `https://stellar.expert/explorer/public/asset/${e.code}-${e.issuer}` };
      } catch (err) { this.log.warn(`Horizon mainnet lookup failed for ${e.code}: ${(err as Error).message}`); return null; }
    }));
    const items = checked.filter((x): x is RwaAsset => x !== null).sort((a, b) => b.holders - a.holders);
    if (!items.length && this.cache) throw new Error('No RWA data available'); // keep serving the last good list
    const value: RwaResult = { source: 'horizon-mainnet+stellar.toml', fetchedAt: new Date().toISOString(), items };
    this.cache = { at: Date.now(), value };
    this.log.log(`RWA list refreshed: ${items.length} of ${declared.length} declared assets verified`);
    return value;
  }
}
