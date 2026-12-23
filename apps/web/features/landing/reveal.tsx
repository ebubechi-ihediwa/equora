'use client';
import { animate, motion, MotionConfig, useInView, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';

const EASE = [0.22, 1, 0.36, 1] as const;

/** One-shot entrance on scroll, with optional hover lift. Honours prefers-reduced-motion. */
export function Reveal({ children, delay = 0, className, lift }: { children: React.ReactNode; delay?: number; className?: string; lift?: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay, ease: EASE }}
        whileHover={lift ? { y: -4, transition: { duration: 0.2 } } : undefined}>
        {children}
      </motion.div>
    </MotionConfig>
  );
}

/** Counts up to an integer the first time it scrolls into view. */
export function CountUp({ to, className }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const v = useMotionValue(0);
  const text = useTransform(v, (n) => Math.round(n).toString());
  useEffect(() => {
    if (!inView) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { v.set(to); return; }
    const c = animate(v, to, { duration: 1.4, ease: EASE });
    return () => c.stop();
  }, [inView, to, v]);
  return <motion.span ref={ref} className={className}>{text}</motion.span>;
}
