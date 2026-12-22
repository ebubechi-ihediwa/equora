'use client';
import { ArrowRight, CheckCircle2, Wallet } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const STANDARDS = ['Stellar', 'Soroban', 'SEP-41 tokens', 'SEP-43 wallets', 'SEP-53 ownership proof'];

/** Braided translucent ribbons, cropped at the section floor (decorative, static). */
function Ribbons() {
  return (
    <svg aria-hidden viewBox="0 0 1440 320" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full opacity-70 sm:h-72">
      <defs>
        <linearGradient id="rb1" x1="0" x2="1"><stop offset="0" stopColor="var(--color-brand)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-brand)" stopOpacity=".55" /><stop offset="1" stopColor="var(--color-accent)" stopOpacity=".55" /></linearGradient>
        <linearGradient id="rb2" x1="1" x2="0"><stop offset="0" stopColor="var(--color-accent)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-accent-300)" stopOpacity=".4" /><stop offset="1" stopColor="var(--color-brand)" stopOpacity=".35" /></linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M-20 ${230 - i * 14} C 260 ${40 + i * 18}, 520 ${330 - i * 10}, 760 ${160 + i * 8} S 1220 ${20 + i * 22}, 1480 ${170 - i * 12}`} fill="none" stroke={i % 2 ? 'url(#rb2)' : 'url(#rb1)'} strokeWidth={22 - i * 3} strokeLinecap="round" />
      ))}
    </svg>
  );
}

function TradePreview() {
  return (
    <div className="relative mx-auto mb-2 h-44 w-full max-w-md" role="img" aria-label="Illustration: a sample buy order that is matched and then settled on-chain. Not live data.">
      <motion.div initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5 }} className="absolute inset-x-6 top-4 rounded-lg bg-surface-card p-4 text-left shadow-overlay ring-1 ring-inset ring-border">
        <div className="flex items-center justify-between"><span className="text-label text-fg-muted">Sample order · illustrative</span><span className="rounded-pill bg-brand-tile px-2 py-0.5 text-micro text-brand">Settled</span></div>
        <p className="mt-2 text-body font-medium">Buy 5 <span className="text-brand">DEMO</span> @ 12.00 DUSD</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-pill bg-surface-deep"><div className="h-full w-full rounded-pill bg-brand" /></div>
      </motion.div>
      <motion.span initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.4 }} className="absolute -left-1 top-0 flex items-center gap-1 rounded-pill bg-surface-raised px-3 py-1 text-label text-fg-secondary ring-1 ring-inset ring-border"><Wallet className="size-3.5 text-accent-300" aria-hidden /> Wallet signs</motion.span>
      <motion.span initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.4 }} className="absolute -right-1 bottom-2 flex items-center gap-1 rounded-pill bg-brand px-3 py-1 text-label font-medium text-on-brand"><CheckCircle2 className="size-3.5" aria-hidden /> Ledger confirmed</motion.span>
    </div>
  );
}

export function Hero() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden border-b border-border" aria-label="Introduction">
        {/* dot-grid texture + one soft lime glow */}
        <div aria-hidden className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] opacity-60" />
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" />
        <Ribbons />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 pb-56 pt-16 text-center sm:px-6 sm:pb-56 sm:pt-20">
          <TradePreview />
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Link href="#how" className="inline-flex h-8 items-center gap-2.5 whitespace-nowrap rounded-pill bg-surface-card px-3.5 text-label text-fg-secondary ring-1 ring-inset ring-border hover:text-fg">
              <span><span className="hidden sm:inline">Stellar </span>Testnet demo<span className="hidden sm:inline"> · fictional companies</span></span><span aria-hidden className="h-3.5 w-px bg-border" /><span className="text-brand">How it works →</span>
            </Link>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }} className="max-w-4xl text-balance text-[clamp(2.5rem,6.2vw,4.5rem)] font-medium leading-[1] tracking-[-0.05em]">
            The equity exchange <span className="text-brand">for the on-chain era.</span>
          </motion.h1>
          <p className="max-w-xl text-body-l text-fg-secondary">Subscribe to tokenised equity with your Stellar wallet, then trade it in a live order book, with every trade settled atomically on-chain.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg"><Link href="/register">Get started <ArrowRight aria-hidden /></Link></Button>
            <Button asChild variant="secondary" size="lg"><Link href="/companies">Explore companies</Link></Button>
            <Link href="#contracts" className="inline-flex h-12 items-center gap-2 rounded-pill bg-surface-card px-4 text-body-sm text-fg-secondary ring-1 ring-inset ring-border hover:text-fg">Read the contracts <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <Link href="/register?role=ISSUER" className="text-label text-fg-tertiary underline-offset-4 hover:text-fg hover:underline">Raising capital? List your company</Link>
        </div>
      </section>
      <section aria-label="Built on" className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-8 sm:px-6">
          <span className="text-label uppercase tracking-[0.12em] text-fg-muted">Built on</span>
          {STANDARDS.map((s) => <span key={s} className="text-body font-medium tracking-tight text-fg-tertiary">{s}</span>)}
        </div>
      </section>
    </MotionConfig>
  );
}
