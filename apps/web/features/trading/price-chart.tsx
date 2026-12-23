'use client';
import { useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { date, dusd } from '@/features/market/format';
import type { TapeDto } from './trading-api';

const RANGES = [['1D', 86_400_000], ['1W', 604_800_000], ['1M', 2_592_000_000], ['ALL', Infinity]] as const;
type Trade = TapeDto['settled'][number];

/** Settled-trade price line with crosshair tooltip. Geometry uses numbers; every label shown is the exact base-unit string formatted with bigint. */
export function PriceChart({ trades, tone }: { trades: Trade[]; tone: 'up' | 'down' | 'flat' }) {
  const [range, setRange] = useState<(typeof RANGES)[number][0]>('ALL');
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const [now] = useState(() => Date.now());
  const pts = useMemo(() => {
    const ms = RANGES.find((r) => r[0] === range)![1];
    return [...trades].filter((t) => now - new Date(t.settledAt).getTime() <= ms).sort((a, b) => +new Date(a.settledAt) - +new Date(b.settledAt));
  }, [trades, range, now]);

  const W = 600, H = 272, PAD = 16;
  const nums = pts.map((t) => Number(BigInt(t.price)));
  const lo = Math.min(...nums), hi = Math.max(...nums);
  const span = hi - lo || 1;
  const x = (i: number) => (pts.length < 2 ? W / 2 : PAD + (i * (W - PAD * 2)) / (pts.length - 1));
  const y = (v: number) => H - PAD - ((v - lo) / span) * (H - PAD * 2 - 8) - 4;
  const line = pts.map((_, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(nums[i]!).toFixed(1)}`).join(' ');
  const stroke = tone === 'down' ? 'var(--color-danger-fg)' : 'var(--color-brand)';
  const tip = hover !== null ? pts[hover] : null;

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const r = ref.current?.getBoundingClientRect();
    if (!r || pts.length === 0) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(pts.length < 2 ? 0 : Math.min(pts.length - 1, Math.max(0, Math.round(((px - PAD) / (W - PAD * 2)) * (pts.length - 1)))));
  }

  return (
    <div>
      <div role="tablist" aria-label="Chart range" className="mb-3 flex gap-1">
        {RANGES.map(([k]) => <button key={k} role="tab" type="button" aria-selected={range === k} onClick={() => setRange(k)} className={cn('h-7 rounded-[4px] px-2 text-[14px] font-medium transition-colors', range === k ? 'bg-fg text-canvas' : 'text-fg-muted hover:text-fg')}>{k}</button>)}
      </div>
      <div className="relative">
        {pts.length === 0 ? (
          <div className="flex h-[272px] items-center justify-center rounded-[8px] bg-surface-deep/60 px-6 text-center text-body-sm text-fg-tertiary">No settled trades in this range. The chart draws real settled trades only.</div>
        ) : (
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[272px] w-full touch-none" role="img" aria-label={`Settled trade prices, ${pts.length} trade${pts.length > 1 ? 's' : ''}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            {[0.2, 0.4, 0.6, 0.8].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="var(--color-border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            {pts.length > 1 && <path d={`${line} L${x(pts.length - 1)} ${H} L${x(0)} ${H} Z`} fill={stroke} fillOpacity=".12" />}
            <path d={pts.length === 1 ? `M0 ${y(nums[0]!)} L${W} ${y(nums[0]!)}` : line} fill="none" stroke={stroke} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            {tip && hover !== null && <><line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="var(--color-fg-muted)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" /><circle cx={x(hover)} cy={y(nums[hover]!)} r="4" fill={stroke} /></>}
          </svg>
        )}
        {tip && hover !== null && (
          <div className="pointer-events-none absolute top-2 w-[117px] rounded-[4px] bg-black/80 p-3 text-white" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 58px), calc(100% - 117px))` }}>
            <p className="num text-[15px] font-bold">{dusd(tip.price)}</p>
            <p className="text-micro text-white/70">{date(tip.settledAt)}</p>
            <p className="text-micro text-white/70">{new Date(tip.settledAt).toLocaleTimeString()}</p>
          </div>
        )}
      </div>
    </div>
  );
}
