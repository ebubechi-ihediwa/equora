'use client';
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';

const COINS = [
  { g: '$', tone: 'silver' }, { g: 'A', tone: 'lime' }, { g: 'N', tone: 'violet' }, { g: '$', tone: 'copper' }, { g: 'V', tone: 'silver' },
  { g: 'A', tone: 'violet' }, { g: '$', tone: 'lime' }, { g: 'N', tone: 'copper' },
] as const;
const N = COINS.length;
const CYCLE_S = 24; // one coin-slot every 3 s

/** Position of a coin along the arc for progress u in [0,1): rises to a peak mid-way, then descends. */
const shape = (u: number) => {
  const peak = Math.sin(u * Math.PI);
  return { left: 4 + u * 90, top: 160 - peak * 128 - u * 14, size: 46 + peak * 34, opacity: Math.min(1, u / 0.1, (1 - u) / 0.1) };
};

function Coin({ i, phase, glyph, tone }: { i: number; phase: MotionValue<number>; glyph: string; tone: string }) {
  const u = useTransform(phase, (p) => (((i / N + p) % 1) + 1) % 1);
  const left = useTransform(u, (v) => `${shape(v).left}%`);
  const top = useTransform(u, (v) => shape(v).top - shape(v).size / 2);
  const size = useTransform(u, (v) => `calc(${shape(v).size}px * var(--cs, 1))`);
  const font = useTransform(u, (v) => `calc(${shape(v).size * 0.38}px * var(--cs, 1))`);
  const opacity = useTransform(u, (v) => shape(v).opacity);
  const zIndex = useTransform(u, (v) => Math.round(shape(v).size));
  return (
    <motion.span aria-hidden className={cn('coin', `coin-${tone}`)} style={{ left, top, width: size, height: size, opacity, zIndex, fontSize: font }}>
      <span>{glyph}</span>
    </motion.span>
  );
}

/** Metallic coins riding an arc: they grow toward the peak and fade at the ends. Static for reduced-motion users. */
export function CoinArc() {
  const reduce = useReducedMotion();
  const phase = useMotionValue(0.02);
  useEffect(() => {
    if (reduce) return;
    const c = animate(phase, phase.get() + 1, { duration: CYCLE_S, ease: 'linear', repeat: Infinity, repeatType: 'loop' });
    return () => c.stop();
  }, [reduce, phase]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[17rem] [--cs:0.7] sm:[--cs:1]">
      {COINS.map((c, i) => <Coin key={i} i={i} phase={phase} glyph={c.g} tone={c.tone} />)}
    </div>
  );
}
