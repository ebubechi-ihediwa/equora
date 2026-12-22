'use client';
import { ArrowRight, Building2, CandlestickChart, ShieldCheck } from 'lucide-react';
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

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden border-b border-border">
        {/* Restrained landing accent: one soft lime glow, no animation loop (Design Language §5.2). */}
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-20 sm:px-6 sm:py-28">
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="rounded-pill border border-border bg-surface-card px-3 py-1 text-label text-fg-secondary">
            Stellar Testnet demo · fictional companies
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }} className="max-w-3xl text-[clamp(2.5rem,6vw,3.75rem)] font-medium leading-[1.08] tracking-tight">
            Own a piece of what <span className="text-brand">comes next.</span>
          </motion.h1>
          <TextEffect per="word" preset="fade" delay={0.15} as="p" className="max-w-2xl text-body-l text-fg-secondary">
            Equora is an equity exchange for technology and Web3 companies. Discover offerings, subscribe with your Stellar wallet, and trade shares with atomic on-chain settlement.
          </TextEffect>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/companies">Explore companies <ArrowRight aria-hidden /></Link></Button>
            <Button asChild variant="secondary" size="lg"><Link href="/register">Get started</Link></Button>
            <Button asChild variant="ghost" size="lg"><Link href="/register?role=ISSUER">List your company</Link></Button>
          </div>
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
