'use client';
import { ArrowRight, CandlestickChart, ChevronLeft, ChevronRight, Copy, Lock, PanelLeft, RotateCw, ScrollText, Share, ShieldCheck } from 'lucide-react';
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform, type Variants } from 'motion/react';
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

/** One ribbon outline. `k` shifts the control points so two phases of the same ribbon can morph into each other. */
const ribbon = (i: number, k: number) => `M-20 ${230 - i * 14} C ${260 + k * 60} ${40 + i * 18 + k * 70}, ${520 - k * 70} ${330 - i * 10 - k * 80}, 760 ${160 + i * 8 + k * 30} S ${1220 + k * 50} ${20 + i * 22 - k * 50}, 1480 ${170 - i * 12 + k * 20}`;

/** Braided ribbons: draw in once, then flow continuously (a slow morph) and drift with scroll. Decorative. */
function Ribbons({ scrollY }: { scrollY: ReturnType<typeof useScroll>['scrollYProgress'] }) {
  const still = useReducedMotion();
  const y = useTransform(scrollY, [0, 1], [0, 70]);
  return (
    <motion.svg aria-hidden style={{ y }} viewBox="0 0 1440 320" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-[12rem] h-56 w-full opacity-70 sm:bottom-[13rem] sm:h-72">
      <defs>
        <linearGradient id="rb1" x1="0" x2="1"><stop offset="0" stopColor="var(--color-brand)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-brand)" stopOpacity=".55" /><stop offset="1" stopColor="var(--color-accent)" stopOpacity=".55" /></linearGradient>
        <linearGradient id="rb2" x1="1" x2="0"><stop offset="0" stopColor="var(--color-accent)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-accent-300)" stopOpacity=".4" /><stop offset="1" stopColor="var(--color-brand)" stopOpacity=".35" /></linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.path key={i} d={ribbon(i, 0)} fill="none" stroke={i % 2 ? 'url(#rb2)' : 'url(#rb1)'} strokeWidth={22 - i * 3} strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }} animate={still ? { pathLength: 1, opacity: 1 } : { pathLength: 1, opacity: 1, d: [ribbon(i, 0), ribbon(i, 1), ribbon(i, -0.6), ribbon(i, 0)] }}
          transition={{ pathLength: { duration: 1.8, delay: 0.3 + i * 0.12, ease: EASE }, opacity: { duration: 1.2, delay: 0.3 + i * 0.12 }, d: { duration: 9 + i * 1.7, delay: 1.2, ease: 'easeInOut', repeat: Infinity } }} />
      ))}
    </motion.svg>
  );
}

const ASKS = [['13.00', '40'], ['12.50', '15']] as const;
const BIDS = [['11.50', '25'], ['11.00', '60'], ['10.50', '120']] as const;
const COMPANIES = [['ASTRA', '12.00', '+2.1%'], ['NOVA', '12.00', '+0.8%'], ['DEMO', '9.40', '-1.2%']] as const;

/** A large, clearly illustrative product window under the headline. Not live data. */
function ProductWindow() {
  return (
    <motion.div initial={{ opacity: 0, y: 48 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.55, ease: EASE }}
      className="relative mx-auto mt-10 w-full max-w-[72rem] overflow-hidden rounded-t-[14px] bg-surface-card shadow-[0_-30px_90px_-30px_rgb(167_252_0/.25)] ring-1 ring-inset ring-border [mask-image:linear-gradient(to_bottom,black_72%,transparent)]"
      role="img" aria-label="Illustration of the Equora markets screen with a company list, price chart and order book. Not live data.">
      {/* Safari-style browser chrome (Magic UI "Safari" mockup pattern) */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-border bg-surface-raised px-4 py-2.5">
        <div className="flex items-center gap-4">
          <span aria-hidden className="flex gap-2"><i className="size-3 rounded-pill bg-danger" /><i className="size-3 rounded-pill bg-orange" /><i className="size-3 rounded-pill bg-brand" /></span>
          <span aria-hidden className="hidden items-center gap-2 text-fg-muted sm:flex"><PanelLeft className="size-4" /><ChevronLeft className="size-4" /><ChevronRight className="size-4" /></span>
        </div>
        <div className="mx-auto flex h-8 w-full max-w-md items-center justify-center gap-2 rounded-[8px] bg-surface-deep text-label text-fg-secondary ring-1 ring-inset ring-border"><Lock className="size-3 text-fg-muted" aria-hidden />equora.app/markets<RotateCw className="ml-auto mr-3 size-3 text-fg-muted" aria-hidden /></div>
        <div className="flex items-center gap-3 text-fg-muted"><span className="rounded-pill bg-surface-deep px-2.5 py-1 text-micro ring-1 ring-inset ring-border">Illustrative</span><Share className="hidden size-4 sm:block" aria-hidden /><Copy className="hidden size-4 sm:block" aria-hidden /></div>
      </div>
      <div className="flex gap-5 border-b border-border px-5 py-2.5 text-label text-fg-muted"><span className="text-fg">Markets</span><span>Portfolio</span><span>Orders</span></div>
      <div className="grid gap-px bg-border md:grid-cols-[1fr_2fr_1fr]">
        <div className="bg-surface-card p-5">
          <p className="text-label text-fg-muted">Companies</p>
          {COMPANIES.map(([t, px, ch]) => <div key={t} className="mt-3 flex items-center justify-between text-body-sm"><span className="font-medium">{t}</span><span className="num text-fg-secondary">{px}</span><span className={`num ${ch.startsWith('-') ? 'text-danger-fg' : 'text-brand'}`}>{ch}</span></div>)}
        </div>
        <div className="bg-surface-card p-5">
          <div className="flex items-baseline justify-between"><p className="text-body font-medium">ASTRA <span className="text-fg-muted">/ DUSD</span></p><p className="num text-heading-s">12.00</p></div>
          <svg viewBox="0 0 400 130" preserveAspectRatio="none" className="mt-3 h-32 w-full" aria-hidden>
            <defs><linearGradient id="hc" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-brand)" stopOpacity=".28" /><stop offset="1" stopColor="var(--color-brand)" stopOpacity="0" /></linearGradient></defs>
            <path d="M0 100 L40 92 L80 98 L120 70 L160 78 L200 52 L240 60 L280 36 L320 44 L360 22 L400 28 V130 H0Z" fill="url(#hc)" />
            <motion.path d="M0 100 L40 92 L80 98 L120 70 L160 78 L200 52 L240 60 L280 36 L320 44 L360 22 L400 28" fill="none" stroke="var(--color-brand)" strokeWidth="2" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 1, ease: EASE }} />
          </svg>
        </div>
        <div className="bg-surface-card p-5 text-body-sm">
          <p className="text-label text-fg-muted">Order book</p>
          {ASKS.map(([pr, q]) => <div key={pr} className="mt-2 flex justify-between"><span className="num text-danger-fg">{pr}</span><span className="num text-fg-muted">{q}</span></div>)}
          <p className="my-2 text-center text-label text-fg-muted">Last settled 12.00</p>
          {BIDS.map(([pr, q]) => <div key={pr} className="mt-2 flex justify-between"><span className="num text-brand">{pr}</span><span className="num text-fg-muted">{q}</span></div>)}
        </div>
      </div>
    </motion.div>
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
        <motion.div style={{ y: textY, opacity: fade }} className="relative mx-auto grid max-w-[84rem] gap-10 px-[clamp(20px,3vw,40px)] pb-0 pt-12 sm:pt-16 ">
          <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-col items-start">
            <motion.div variants={rise}>
              <Link href="#how" className="inline-flex h-[31px] items-center gap-3 whitespace-nowrap rounded-pill bg-surface-card px-3.5 text-[12.5px] font-medium text-fg-secondary ring-1 ring-inset ring-border transition-colors hover:text-fg">
                <span>Introducing Equora<span className="hidden sm:inline"> on Stellar Testnet</span></span><span aria-hidden className="h-3.5 w-px bg-border" /><span className="flex items-center gap-1 text-fg">Learn more <ArrowRight className="size-3.5" aria-hidden /></span>
              </Link>
            </motion.div>
            <h1 className="mt-5 text-[clamp(2.15rem,5.6vw,4.25rem)] font-medium leading-[1] tracking-[-0.05em]">
              <RiseLine words={['The', 'equity', 'exchange']} />
              <RiseLine words={['for', 'the', 'on-chain', 'era.']} className="text-fg-muted" />
            </h1>
            <motion.p variants={rise} className="mt-6 max-w-[46ch] text-[17px] leading-[1.45] tracking-[-0.01em] text-fg-secondary">Subscribe to tokenised equity with your Stellar wallet, then trade it in a live order book. Every trade settles atomically on-chain.</motion.p>
          </motion.div>
          
          <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-wrap items-center justify-between gap-4 lg:mt-0">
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
        <ProductWindow />
        </motion.div>
      </section>
      <section aria-label="Built on" className="border-b border-border">
        <div className="mx-auto flex max-w-[84rem] items-center gap-8 px-[clamp(20px,3vw,40px)] py-7">
          <span className="shrink-0 text-label uppercase tracking-[0.12em] text-fg-muted">Built on</span>
          <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <motion.ul className="flex w-max items-center gap-12 pr-12 motion-reduce:!transform-none" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 28, ease: 'linear', repeat: Infinity }}>
              {[...STANDARDS, ...STANDARDS].map((s, i) => (
                <li key={i} aria-hidden={i >= STANDARDS.length} className="flex items-center gap-12 whitespace-nowrap text-body font-medium tracking-tight text-fg-tertiary">
                  {s}<span aria-hidden className="size-1 rounded-pill bg-border" />
                </li>
              ))}
            </motion.ul>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
