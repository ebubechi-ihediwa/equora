'use client';
import { ExternalLink, Info } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { LogoTile, Panel } from '@/components/shared/asset';
import { StatusPill } from '@/components/shared/listing';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { cn } from '@/lib/utils';
import { useRwaAssetsQuery } from './catalog-api';
import { useListOfferingsQuery } from './market-api';

const whole = (v: string) => BigInt(v.split('.')[0] || '0').toLocaleString('en-US');

/** Equora demo tokens that are modelled on a real asset, keyed by issuer domain and code. A hand-kept list: matching on the code alone would also pair look-alikes. */
const DEMO_COUNTERPART: Record<string, string> = { 'mintx.co:GOLD': 'DGOLD' };

/** Real-world assets on Stellar mainnet from named issuers. Read-only reference: Equora does not list, hold or trade them. */
export function RwaAssets() {
  const { data, isLoading, isError, refetch } = useRwaAssetsQuery();
  const { data: offerings } = useListOfferingsQuery();
  const [category, setCategory] = useState('all');
  const categories = [...new Set(data?.items.map((a) => a.category) ?? [])].sort();
  const items = (data?.items ?? []).filter((a) => category === 'all' || a.category === category);
  const demoFor = (domain: string, code: string) => {
    const ticker = DEMO_COUNTERPART[`${domain}:${code}`];
    return ticker ? offerings?.items.find((o) => o.ticker === ticker) : undefined;
  };
  const chip = (on: boolean) => cn('h-8 shrink-0 rounded-pill px-3 text-label font-medium transition-colors', on ? 'bg-surface-raised text-fg ring-1 ring-inset ring-border' : 'text-fg-muted hover:text-fg');
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Real assets on Stellar (reference)" description="Tokenised real-world assets issued on Stellar mainnet, shown for context. Equora's demo tokens are modelled on some of them." />
      <p className="flex items-start gap-2 rounded-card bg-surface-card p-3 text-label text-fg-tertiary ring-1 ring-inset ring-border"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />These are not Equora listings. Equora has no relationship with these issuers and cannot trade, hold or vouch for these assets. An asset appears only when the issuer&apos;s stellar.toml names it and its account on the ledger points back to the same site. Categories are as the issuer declares them.</p>
      {isError ? <ErrorState message="The real-asset list is unavailable right now." onRetry={refetch} />
        : isLoading || !data ? <div className="h-64 animate-pulse rounded-card bg-surface-card" />
        : !data.items.length ? <EmptyState icon={Info} title="No verified assets found" description="None of the listed issuers could be verified right now. Try again later." />
        : (
          <Panel title="Verified on mainnet" action={<span className="text-label text-fg-muted">{items.length} of {data.items.length} · read-only</span>}>
            <div className="-mt-2 mb-3 flex gap-1 overflow-x-auto" role="group" aria-label="Filter by category">
              {['all', ...categories].map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>{c === 'all' ? 'All' : c}</button>)}
            </div>
            <ul className="divide-y divide-border">
              {items.map((a) => {
                const demo = demoFor(a.domain, a.code);
                return (
                  <li key={`${a.code}-${a.issuer}`} className="flex flex-wrap items-center gap-3 py-3">
                    <LogoTile size="sm" name={a.code} src={a.image} round />
                    <div className="min-w-0 flex-1">
                      <p className="num truncate text-body font-medium">{a.code}<span className="ml-2 font-normal text-fg-secondary">{a.name ?? ''}</span></p>
                      <p className="truncate text-label text-fg-muted">{a.org ?? a.domain} · {a.domain}</p>
                      {a.description && <p className="mt-0.5 line-clamp-2 text-label text-fg-tertiary">{a.description}</p>}
                      {demo && <Link href={`/offerings/${demo.id}`} className="mt-1 inline-block text-label text-brand hover:underline">Equora demo token modelled on this: {demo.ticker} (not this asset) →</Link>}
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
                );
              })}
            </ul>
            <p className="mt-3 text-micro text-fg-muted">Source: Stellar Horizon (mainnet) and issuer stellar.toml files · updated {new Date(data.fetchedAt).toLocaleTimeString()}</p>
          </Panel>
        )}
    </div>
  );
}
