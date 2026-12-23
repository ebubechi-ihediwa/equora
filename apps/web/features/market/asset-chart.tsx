'use client';
import { useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { CatalogCandle } from './catalog-api';

const RANGES = [['1W', 7], ['1M', 30], ['3M', 90], ['ALL', Infinity]] as const;

/** Daily close prices (in XLM) from Horizon trade aggregations. Geometry uses numbers; the labels are Horizon's own decimal strings. */
export function AssetChart({ candles, quote }: { candles: CatalogCandle[]; quote: string }) {
  const [range, setRange] = useState<(typeof RANGES)[number][0]>('ALL');
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const pts = useMemo(() => {
    const days = RANGES.find((r) => r[0] === range)![1];
    return days === Infinity ? candles : candles.slice(-days);
  }, [candles, range]);
  const W = 600, H = 272, PAD = 16;
  const nums = pts.map((c) => Number(c.close));
  const lo = Math.min(...nums), hi = Math.max(...nums), span = hi - lo || 1;
  const x = (i: number) => (pts.length < 2 ? W / 2 : PAD + (i * (W - PAD * 2)) / (pts.length - 1));
  const y = (v: number) => hi === lo ? H / 2 : H - PAD - ((v - lo) / span) * (H - PAD * 2 - 8) - 4;
  const line = pts.map((_, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(nums[i]!).toFixed(1)}`).join(' ');
  const tip = hover !== null ? pts[hover] : null;
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !pts.length) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(pts.length < 2 ? 0 : Math.min(pts.length - 1, Math.max(0, Math.round(((px - PAD) / (W - PAD * 2)) * (pts.length - 1)))));
  };
  return (
    <div>
      <div role="tablist" aria-label="Chart range" className="mb-3 flex gap-1">
        {RANGES.map(([k]) => <button key={k} role="tab" type="button" aria-selected={range === k} onClick={() => setRange(k)} className={cn('h-7 rounded-[4px] px-2 text-[14px] font-medium transition-colors', range === k ? 'bg-fg text-canvas' : 'text-fg-muted hover:text-fg')}>{k}</button>)}
      </div>
      <div className="relative">
        {pts.length === 0 ? (
          <div className="flex h-[272px] items-center justify-center rounded-card bg-surface-deep/60 px-6 text-center text-body-sm text-fg-tertiary">No trades against {quote} on the Stellar DEX in this period. The chart draws real trades only.</div>
        ) : (
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[272px] w-full touch-none" role="img" aria-label={`Daily closing price in ${quote}, ${pts.length} day${pts.length > 1 ? 's' : ''} with trades`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            {[0.2, 0.4, 0.6, 0.8].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="var(--color-border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            {pts.length > 1 && <path d={`${line} L${x(pts.length - 1)} ${H} L${x(0)} ${H} Z`} fill="var(--color-brand)" fillOpacity=".12" />}
            <path d={pts.length === 1 ? `M0 ${y(nums[0]!)} L${W} ${y(nums[0]!)}` : line} fill="none" stroke="var(--color-brand)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            {tip && hover !== null && <><line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="var(--color-fg-muted)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" /><circle cx={x(hover)} cy={y(nums[hover]!)} r="4" fill="var(--color-brand)" /></>}
          </svg>
        )}
        {tip && hover !== null && (
          <div className="pointer-events-none absolute top-2 w-[140px] rounded-[4px] bg-black/80 p-3 text-white" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 70px), calc(100% - 140px))` }}>
            <p className="num text-[15px] font-bold">{Number(tip.close).toPrecision(5)} {quote}</p>
            <p className="text-micro text-white/70">{new Date(tip.t).toLocaleDateString()}</p>
            <p className="text-micro text-white/70">{tip.trades} trade{tip.trades === 1 ? '' : 's'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
