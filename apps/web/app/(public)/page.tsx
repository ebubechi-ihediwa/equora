'use client';
import { ArrowRight, ArrowLeftRight, Building2, CandlestickChart, CheckCircle2, KeyRound, ShieldCheck, Wallet } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BorderBeam } from '@/components/magicui/border-beam';
import { TextEffect } from '@/components/motion-primitives/text-effect';
import { Card } from '@/components/ui/card';

const STEPS = [
  { icon: Building2, title: 'Primary market', body: 'Companies create equity offerings. Eligible investors subscribe and receive demo equity tokens issued by a Soroban contract.' },
  { icon: CandlestickChart, title: 'Secondary market', body: 'Shareholders list shares with limit orders. Equora matches compatible orders; the trade only completes after on-chain settlement is verified.' },
  { icon: ShieldCheck, title: 'Wallet-controlled', body: 'You sign every transaction in your own Stellar wallet. Equora never holds your keys and cannot move your assets.' },
];

const FACTS = [
  { icon: ArrowLeftRight, value: 'Atomic', label: 'on-chain settlement' },
  { icon: KeyRound, value: '0 keys', label: 'held by Equora' },
  { icon: ShieldCheck, value: 'Testnet', label: 'demo assets only' },
];

/** Illustrative product preview (not live data): an order moving from matched to settled. */
function TradeCluster() {
  return (
    <div className="relative mb-2 h-44 w-full max-w-md" role="img" aria-label="Illustration: a sample buy order that is matched and then settled on-chain. Not live data.">
      <motion.div initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5 }}
        className="absolute inset-x-6 top-4 rounded-lg border border-border bg-surface-card p-4 text-left shadow-overlay">
        <div className="flex items-center justify-between">
          <span className="text-label text-fg-muted">Sample order · illustrative</span>
          <span className="rounded-pill bg-brand-tile px-2 py-0.5 text-micro text-brand">Settled</span>
        </div>
        <p className="mt-2 text-body font-medium">Buy 5 <span className="text-brand">DEMO</span> @ 12.00 DUSD</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-pill bg-surface-deep"><div className="h-full w-full rounded-pill bg-brand" /></div>
      </motion.div>
      <motion.span initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.4 }}
        className="absolute -left-1 top-0 flex items-center gap-1 rounded-pill border border-border bg-surface-raised px-3 py-1 text-label text-fg-secondary">
        <Wallet className="size-3.5 text-accent-300" aria-hidden /> Wallet signs
      </motion.span>
      <motion.span initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.4 }}
        className="absolute -right-1 bottom-2 flex items-center gap-1 rounded-pill bg-brand px-3 py-1 text-label font-medium text-on-brand">
        <CheckCircle2 className="size-3.5" aria-hidden /> Ledger confirmed
      </motion.span>
    </div>
  );
}

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden border-b border-border">
        {/* Restrained landing accent: one soft lime glow, entrance-only motion, no loops (Design Language §5.2). */}
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 pb-16 pt-12 text-center sm:px-6 sm:pt-16">
          <TradeCluster />
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }} className="max-w-4xl text-balance text-[clamp(2.25rem,6vw,3.75rem)] font-medium leading-[1.08] tracking-tight">
            Own a piece of <span className="text-brand">what comes next.</span>
          </motion.h1>
          <TextEffect per="word" preset="fade" delay={0.15} as="p" className="max-w-xl text-body-l text-fg-secondary">
            Discover tokenised equity, subscribe with your Stellar wallet, and trade shares with atomic on-chain settlement.
          </TextEffect>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-pill"><Link href="/register">Get started <ArrowRight aria-hidden /></Link></Button>
            <Button asChild variant="secondary" size="lg" className="rounded-pill"><Link href="/companies">Explore companies</Link></Button>
          </div>
          <Link href="/register?role=ISSUER" className="text-label text-fg-tertiary underline-offset-4 hover:text-fg hover:underline">Raising capital? List your company</Link>
          <dl className="mt-6 grid w-full max-w-2xl grid-cols-3 gap-4 border-t border-border pt-6">
            {FACTS.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <Icon className="size-4 text-brand" aria-hidden />
                <dt className="text-heading-s font-medium">{value}</dt>
                <dd className="text-label text-fg-muted">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6" aria-label="The demo journey">
        {/* The one decorative accent on the page: a single border beam in brand lime → data violet (token colours only). */}
        <div className="relative overflow-hidden rounded-lg border border-border bg-surface-card p-6">
          <BorderBeam size={220} duration={10} colorFrom="var(--color-brand)" colorTo="var(--color-accent)" />
          <h2 className="text-heading-s font-medium">The complete lifecycle, on Stellar Testnet</h2>
          <ol className="mt-4 grid gap-3 text-body-sm text-fg-secondary sm:grid-cols-5">
            {['Offering approved', 'Investor subscribes', 'Tokens issued', 'Shares listed for sale', 'Atomic settlement'].map((s, i) => (
              <li key={s} className="flex items-center gap-2"><span className="num flex size-6 shrink-0 items-center justify-center rounded-pill bg-brand-tile text-label text-brand">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:px-6 md:grid-cols-3" aria-label="How Equora works">
        {STEPS.map(({ icon: Icon, title, body }) => (
          <Card key={title}>
            <div className="flex size-10 items-center justify-center rounded-md bg-brand-tile text-brand"><Icon className="size-5" aria-hidden /></div>
            <h2 className="text-heading-s font-medium">{title}</h2>
            <p className="text-body-sm text-fg-tertiary">{body}</p>
          </Card>
        ))}
      </section>
    </MotionConfig>
  );
}
