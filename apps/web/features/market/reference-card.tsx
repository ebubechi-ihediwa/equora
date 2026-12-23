'use client';
import { ExternalLink } from 'lucide-react';
import { DetailCard } from '@/components/shared/detail';
import { cn } from '@/lib/utils';
import type { CatalogReference } from './catalog-api';

/** Seven-day price line. Geometry only; the numbers shown elsewhere are CoinGecko's own strings. */
function Spark({ points, up }: { points: number[]; up: boolean }) {
  if (points.length < 2) return null;
  const W = 200, H = 48, lo = Math.min(...points), hi = Math.max(...points), span = hi - lo || 1;
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * W).toFixed(1)} ${(H - 4 - ((v - lo) / span) * (H - 8)).toFixed(1)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-12 w-full" role="img" aria-label="Seven-day price trend"><path d={d} fill="none" stroke={up ? 'var(--color-brand)' : 'var(--color-danger-fg)'} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>;
}

const usd = (v: string) => Number(v).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: Number(v) < 10 ? 4 : 2 });

/** Market data for the real-world token that shares this asset's code. It is not the Testnet asset above. */
export function ReferenceCard({ r, code }: { r: CatalogReference; code: string }) {
  const change = r.change24hPct !== null ? Number(r.change24hPct) : null;
  return (
    <DetailCard title="Real-world reference">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.image ? <img src={r.image} alt="" referrerPolicy="no-referrer" className="size-10 rounded-pill" /> : null}
        <div className="min-w-0"><p className="truncate text-body font-medium">{r.name}</p><p className="num text-label text-fg-muted">{r.symbol}</p></div>
        <div className="ml-auto text-right">
          <p className="num text-[22px] font-medium leading-none">{r.priceUsd ? usd(r.priceUsd) : '—'}</p>
          {change !== null && <p className={cn('num mt-1 text-label', change < 0 ? 'text-danger-fg' : 'text-brand')}>{change < 0 ? '−' : '+'}{Math.abs(change).toFixed(2)}% 24h</p>}
        </div>
      </div>
      <Spark points={r.sparkline7d} up={(change ?? 0) >= 0} />
      {r.marketCapUsd && <p className="text-label text-fg-muted">Market cap <span className="num text-fg-secondary">{Number(r.marketCapUsd).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}</span></p>}
      {r.description && <p className="line-clamp-4 text-body-sm text-fg-tertiary">{r.description}</p>}
      <p className="text-micro text-fg-muted">{r.match === 'domain' ? <>Matched by symbol and website: this issuer proved it controls {r.homepage ? new URL(r.homepage).hostname : 'its domain'} in its stellar.toml. This is mainnet {r.symbol} data, not this Testnet {code} asset, which has no value.</> : <>Reference data for the mainnet token {r.symbol}, not for this Testnet {code} asset, which has no value.</>} Source: <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">CoinGecko <ExternalLink className="size-3" aria-hidden /></a> · updated {new Date(r.fetchedAt).toLocaleTimeString()}</p>
    </DetailCard>
  );
}
