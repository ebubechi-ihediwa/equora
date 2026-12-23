'use client';
import { ChevronRight, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { LogoTile, Panel } from '@/components/shared/asset';
import { StatusPill } from '@/components/shared/listing';
import { useCatalogAssetsQuery } from './catalog-api';

/** Exact grouping of a decimal string (no floats): "16995362.6464474" -> "16,995,362". */
const whole = (v: string) => BigInt(v.split('.')[0] || '0').toLocaleString('en-US');
const short = (k: string) => `${k.slice(0, 4)}…${k.slice(-4)}`;

/** Read-only view of real assets on Stellar Testnet (Horizon). Not Equora offerings and not tradable here. */
export function TestnetCatalog() {
  const { data, isLoading, isError } = useCatalogAssetsQuery();
  return (
    <Panel title="Stellar Testnet assets" action={<span className="text-label text-fg-muted">External data · read-only</span>}>
      <p className="-mt-2 mb-3 text-label text-fg-tertiary">Live from Horizon. Anyone can issue any asset code on Testnet, so check the issuer before trusting a name. These are not Equora offerings and cannot be traded here.</p>
      {isLoading ? <div className="h-40 animate-pulse rounded-card bg-surface-deep" />
        : isError || !data ? <p className="py-4 text-body-sm text-fg-tertiary">The Testnet asset list is unavailable right now.</p>
        : !data.items.length ? <p className="py-4 text-body-sm text-fg-tertiary">No matching assets found.</p> : (
          <>
            <ul className="divide-y divide-border">
              {data.items.map((a) => (
                <li key={`${a.code}-${a.issuer}`} className="relative flex flex-wrap items-center gap-3 py-3 transition-colors hover:bg-surface-raised/40">
                  <LogoTile size="sm" name={a.code} src={a.logo} round />
                  <div className="min-w-0 flex-1">
                    <Link href={`/catalog/${a.code}-${a.issuer}`} className="num inline-flex items-center gap-1 text-body font-medium after:absolute after:inset-0 hover:text-brand">{a.code}<ChevronRight className="size-3.5 text-fg-muted" aria-hidden /></Link>
                    <p className="num truncate text-label text-fg-muted">{a.homeDomain ?? 'No home domain'} · issuer {short(a.issuer)}</p>
                  </div>
                  <div className="hidden gap-1.5 sm:flex">
                    {a.logo && !a.homeDomain && <span title="The logo is that of the real-world token with this code. This issuer has no verified home domain."><StatusPill>Unverified issuer</StatusPill></span>}
                    {a.authRequired && <StatusPill tone="warning">Permissioned</StatusPill>}
                    {a.clawback && <StatusPill>Clawback</StatusPill>}
                  </div>
                  <div className="text-right"><p className="num text-body font-medium">{a.holders.toLocaleString('en-US')}</p><p className="text-label text-fg-muted">holders</p></div>
                  <div className="hidden w-32 text-right md:block"><p className="num text-body font-medium">{whole(a.supply)}</p><p className="text-label text-fg-muted">supply</p></div>
                  <a href={a.explorerUrl} target="_blank" rel="noreferrer" aria-label={`View ${a.code} on Stellar Expert`} className="relative z-10 flex size-8 items-center justify-center rounded-pill text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg"><ExternalLink className="size-4" /></a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-micro text-fg-muted">Source: Stellar Horizon (Testnet) · updated {new Date(data.fetchedAt).toLocaleTimeString()}</p>
          </>
        )}
    </Panel>
  );
}
