'use client';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { LogoTile, Panel } from '@/components/shared/asset';
import { StatusPill } from '@/components/shared/listing';
import { useRwaAssetsQuery } from './catalog-api';

const whole = (v: string) => BigInt(v.split('.')[0] || '0').toLocaleString('en-US');

/**
 * Real-world assets on Stellar mainnet from named issuers. Read-only; Equora does not list, hold or trade them.
 * Collapsed by default and fetched only when opened: it is reference material, not part of the demo, and it must not depend on third-party sites loading.
 */
export function RwaCatalog() {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useRwaAssetsQuery(undefined, { skip: !open });
  return (
    <Panel title="Real assets on Stellar mainnet (reference only)" action={
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="rwa-body" className="flex items-center gap-1 text-label text-brand hover:underline">
        {open ? 'Hide' : 'Show'}<ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>}>
      <p className="-mt-2 text-label text-fg-tertiary">These are not Equora listings. Equora has no relationship with these issuers and cannot trade, hold or vouch for these assets.</p>
      <div id="rwa-body" hidden={!open} className="mt-3">
        {!open ? null : <p className="mb-3 text-label text-fg-tertiary">Issued on Stellar mainnet by the issuers listed below. An asset shows here only when the issuer&apos;s stellar.toml names it and its account on the ledger points back to the same site. Categories are as the issuer declares them.</p>}
      {!open ? null : isError ? <p className="py-4 text-body-sm text-fg-tertiary">The real-asset list is unavailable right now.</p>
        : isLoading || !data ? <div className="h-40 animate-pulse rounded-card bg-surface-deep" />
        : !data.items.length ? <p className="py-4 text-body-sm text-fg-tertiary">No verified assets found.</p> : (
        <>
          <ul className="divide-y divide-border">
            {data.items.map((a) => (
              <li key={`${a.code}-${a.issuer}`} className="flex flex-wrap items-center gap-3 py-3">
                <LogoTile size="sm" name={a.code} src={a.image} round />
                <div className="min-w-0 flex-1">
                  <p className="num truncate text-body font-medium">{a.code}<span className="ml-2 font-normal text-fg-secondary">{a.name ?? ''}</span></p>
                  <p className="truncate text-label text-fg-muted">{a.org ?? a.domain} · {a.domain}</p>
                </div>
                <div className="hidden gap-1.5 sm:flex">
                  <StatusPill>{a.category}</StatusPill>
                  {a.authRequired && <StatusPill tone="warning">Permissioned</StatusPill>}
                  {a.clawback && <StatusPill>Clawback</StatusPill>}
                </div>
                <div className="text-right"><p className="num text-body font-medium">{a.holders.toLocaleString('en-US')}</p><p className="text-label text-fg-muted">holders</p></div>
                <div className="hidden w-32 text-right md:block"><p className="num text-body font-medium">{whole(a.supply)}</p><p className="text-label text-fg-muted">supply</p></div>
                <a href={a.explorerUrl} target="_blank" rel="noreferrer noopener" aria-label={`View ${a.code} on Stellar Expert`} className="flex size-8 items-center justify-center rounded-pill text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg"><ExternalLink className="size-4" /></a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-micro text-fg-muted">Source: Stellar Horizon (mainnet) and issuer stellar.toml files · updated {new Date(data.fetchedAt).toLocaleTimeString()}</p>
        </>
      )}
      </div>
    </Panel>
  );
}
