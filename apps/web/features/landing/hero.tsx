'use client';
import { ArrowRight, CandlestickChart, CheckCircle2, ScrollText, ShieldCheck, Wallet } from 'lucide-react';
import { motion, MotionConfig, useScroll, useTransform, type Variants } from 'motion/react';
import Link from 'next/link';
import { useRef } from 'react';

const EASE = [0.22, 1, 0.36, 1] as const;
const STANDARDS = ['Stellar', 'Soroban', 'SEP-41 tokens', 'SEP-43 wallets', 'SEP-53 ownership proof'];

const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } };
const rise: Variants = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };

/** Each word slides up out of a mask: the headline "types in" without a loop. */
function RiseLine({ words, className }: { words: string[]; className?: string }) {
  return (
    <span className={`block ${className ?? ''}`}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span className="inline-block" variants={{ hidden: { y: '110%' }, show: { y: 0, transition: { duration: 0.7, ease: EASE } } }}>{w}&nbsp;</motion.span>
        </span>
      ))}
    </span>
  );
}

/** Braided ribbons: draw in once, then drift with scroll (parallax). Decorative. */
function Ribbons({ scrollY }: { scrollY: ReturnType<typeof useScroll>['scrollYProgress'] }) {
  const y = useTransform(scrollY, [0, 1], [0, 70]);
  return (
    <motion.svg aria-hidden style={{ y }} viewBox="0 0 1440 320" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full opacity-70 sm:h-72">
      <defs>
        <linearGradient id="rb1" x1="0" x2="1"><stop offset="0" stopColor="var(--color-brand)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-brand)" stopOpacity=".55" /><stop offset="1" stopColor="var(--color-accent)" stopOpacity=".55" /></linearGradient>
        <linearGradient id="rb2" x1="1" x2="0"><stop offset="0" stopColor="var(--color-accent)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-accent-300)" stopOpacity=".4" /><stop offset="1" stopColor="var(--color-brand)" stopOpacity=".35" /></linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.path key={i} d={`M-20 ${230 - i * 14} C 260 ${40 + i * 18}, 520 ${330 - i * 10}, 760 ${160 + i * 8} S 1220 ${20 + i * 22}, 1480 ${170 - i * 12}`} fill="none" stroke={i % 2 ? 'url(#rb2)' : 'url(#rb1)'} strokeWidth={22 - i * 3} strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.8, delay: 0.3 + i * 0.12, ease: EASE }} />
      ))}
    </motion.svg>
  );
}

function TradePreview() {
  return (
    <div className="relative mx-auto h-64 w-full max-w-sm" role="img" aria-label="Illustration: a sample buy order that is matched and then settled on-chain. Not live data.">
      <motion.div initial={{ opacity: 0, y: 24, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
        className="absolute inset-x-2 top-10 rounded-lg bg-surface-card p-4 text-left shadow-overlay ring-1 ring-inset ring-border">
        <div className="flex items-center justify-between"><span className="text-label text-fg-muted">Sample order · illustrative</span><span className="rounded-pill bg-brand-tile px-2 py-0.5 text-micro text-brand">Settled</span></div>
        <p className="mt-2 text-body font-medium">Buy 5 <span className="text-brand">DEMO</span> @ 12.00 DUSD</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-pill bg-surface-deep"><motion.div className="h-full origin-left rounded-pill bg-brand" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.2, delay: 1.1, ease: EASE }} /></div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-label"><div><dt className="text-fg-muted">Matched</dt><dd className="num">5 @ 12.00</dd></div><div><dt className="text-fg-muted">Total</dt><dd className="num">60.00 DUSD</dd></div></dl>
      </motion.div>
      <motion.span initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9, duration: 0.5, ease: EASE }} className="absolute -left-2 top-4 flex items-center gap-1.5 rounded-pill bg-surface-raised px-3 py-1.5 text-label text-fg-secondary ring-1 ring-inset ring-border"><Wallet className="size-3.5 text-accent-300" aria-hidden /> Wallet signs</motion.span>
      <motion.span initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.4, duration: 0.5, ease: EASE }} className="absolute -right-2 bottom-6 flex items-center gap-1.5 rounded-pill bg-brand px-3 py-1.5 text-label font-medium text-on-brand"><CheckCircle2 className="size-3.5" aria-hidden /> Ledger confirmed</motion.span>
    </div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);
  return (
    <MotionConfig reducedMotion="user">
      <section ref={ref} className="relative overflow-hidden border-b border-border" aria-label="Introduction">
        <div aria-hidden className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] opacity-60" />
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/3 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" />
        <Ribbons scrollY={scrollYProgress} />
        <motion.div style={{ y: textY, opacity: fade }} className="relative mx-auto grid max-w-[84rem] gap-10 px-[clamp(20px,3vw,40px)] pb-48 pt-14 sm:pb-64 sm:pt-24 lg:grid-cols-[1.75fr_1fr] lg:items-center">
          <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-col items-start">
            <motion.div variants={rise}>
              <Link href="#how" className="inline-flex h-[31px] items-center gap-3 whitespace-nowrap rounded-pill bg-surface-card px-3.5 text-[12.5px] font-medium text-fg-secondary ring-1 ring-inset ring-border transition-colors hover:text-fg">
                <span>Introducing Equora<span className="hidden sm:inline"> on Stellar Testnet</span></span><span aria-hidden className="h-3.5 w-px bg-border" /><span className="flex items-center gap-1 text-fg">Learn more <ArrowRight className="size-3.5" aria-hidden /></span>
              </Link>
            </motion.div>
            <h1 className="mt-5 text-[clamp(2.6rem,5.6vw,4.25rem)] font-medium leading-[1] tracking-[-0.05em]">
              <RiseLine words={['The', 'equity', 'exchange']} />
              <RiseLine words={['for', 'the', 'on-chain', 'era.']} className="text-brand" />
            </h1>
            <motion.p variants={rise} className="mt-6 max-w-[46ch] text-[17px] leading-[1.45] tracking-[-0.01em] text-fg-secondary">Subscribe to tokenised equity with your Stellar wallet, then trade it in a live order book. Every trade settles atomically on-chain.</motion.p>
          </motion.div>
          <div className="hidden lg:block"><TradePreview /></div>

          <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-wrap items-center justify-between gap-4 lg:col-span-2 lg:mt-2">
            <motion.div variants={rise} className="flex flex-wrap items-center gap-3">
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link href="/register" className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-sm bg-brand px-5 text-[15px] font-medium text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/.45),0_8px_22px_rgb(167_252_0/.18)] transition-colors hover:bg-brand-shade-1">
                  <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  <span className="relative">Get started</span><ArrowRight className="relative size-4" aria-hidden />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link href="/companies" className="inline-flex h-12 items-center rounded-sm bg-surface-raised px-5 text-[15px] font-medium ring-1 ring-inset ring-border transition-colors hover:bg-surface-card">Explore companies</Link>
              </motion.div>
            </motion.div>
            <motion.div variants={rise} className="flex items-center gap-3 rounded-pill bg-surface-card py-2.5 pl-5 pr-3 ring-1 ring-inset ring-border">
              <span className="text-body-sm text-fg-secondary">Explore the demo</span><span aria-hidden className="h-4 w-px bg-border" />
              <div className="flex items-center gap-1">
                {[[CandlestickChart, 'Markets', '/markets'], [ScrollText, 'Contracts', '/#contracts'], [ShieldCheck, 'Verify on the ledger', '/#verify']].map(([Icon, label, href]) => {
                  const I = Icon as typeof ShieldCheck;
                  return <motion.span key={label as string} whileHover={{ scale: 1.15, y: -2 }}><Link href={href as string} aria-label={label as string} title={label as string} className="flex size-8 items-center justify-center rounded-pill text-brand hover:bg-brand-tile"><I className="size-[18px]" aria-hidden /></Link></motion.span>;
                })}
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>
      <section aria-label="Built on" className="border-b border-border">
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-center gap-x-10 gap-y-3 px-[clamp(20px,3vw,40px)] py-8">
          <span className="text-label uppercase tracking-[0.12em] text-fg-muted">Built on</span>
          {STANDARDS.map((s, i) => <motion.span key={s} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, duration: 0.4 }} className="text-body font-medium tracking-tight text-fg-tertiary">{s}</motion.span>)}
        </div>
      </section>
    </MotionConfig>
  );
}
