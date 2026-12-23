'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import { Heading, Illustrative, Section } from './primitives';

const MOCKS = [
  'Subscribed · 10 ASTRA',
  'Buy 5 @ 12.00 · reserved 60.00 DUSD',
  'Matched · not a trade yet',
  'Buyer ✓  ·  Seller ✓',
  'Settled · ledger confirmed',
];

const STEPS = [
  { n: '01', title: 'Subscribe', body: 'An approved investor buys shares in an open offering. The wallet signs one transaction; the offering contract moves DUSD to the issuer and mints the shares.', tag: 'Primary market' },
  { n: '02', title: 'Place an order', body: 'Set a limit price and quantity. Equora reserves the DUSD or shares you would need, so the same balance cannot be promised twice.', tag: 'Secondary market' },
  { n: '03', title: 'Match', body: 'Orders match by price, then time, at the resting order’s price, with partial fills and no self-trades. A match is not a trade yet.', tag: 'Secondary market' },
  { n: '04', title: 'Both sign', body: 'The buyer and the seller each approve their own part of one settlement in their own wallet. The platform pays fees but cannot change the call.', tag: 'Wallet-controlled' },
  { n: '05', title: 'Settle', body: 'One atomic contract call swaps DUSD for shares. Only when the ledger confirms does the trade become settled, appear on the tape and set the price.', tag: 'On-chain' },
];

export function Lifecycle() {
  const track = useRef<HTMLUListElement>(null);
  const by = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * 340, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <Section id="how" className="pb-20" label="How a trade works">
      <div className="mb-10 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <Heading lead="From first subscription to settled trade," rest="in five steps." />
        <div className="flex items-end justify-between gap-6">
          <p className="text-body text-fg-secondary">No step moves assets until you sign it, and the last one only counts once the ledger says so.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => by(-1)} aria-label="Previous steps" className="flex size-10 items-center justify-center rounded-pill bg-surface-card ring-1 ring-inset ring-border hover:bg-surface-raised"><ChevronLeft className="size-4" aria-hidden /></button>
            <button type="button" onClick={() => by(1)} aria-label="Next steps" className="flex size-10 items-center justify-center rounded-pill bg-surface-card ring-1 ring-inset ring-border hover:bg-surface-raised"><ChevronRight className="size-4" aria-hidden /></button>
          </div>
        </div>
      </div>
      <ul ref={track} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        {STEPS.map((s, i) => (
          <motion.li key={s.n} className="w-[300px] shrink-0 snap-start" initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} whileHover={{ y: -4 }}>
            <article className={`flex h-full min-h-[328px] flex-col rounded-[10px] p-[26px] ring-1 ring-inset ring-border ${i % 2 ? 'bg-surface-raised' : 'bg-surface-card'}`}>
              <span className="num text-heading-m font-medium tracking-tight text-brand">{s.n}</span>
              <h3 className="mt-6 text-[19px] font-medium tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2 flex-1 text-body-sm text-fg-tertiary">{s.body}</p>
              <div className="mt-4 flex items-center justify-between gap-2 rounded-[6px] bg-surface-deep px-3 py-2.5 text-label ring-1 ring-inset ring-border"><span className="num truncate">{MOCKS[i]}</span><Illustrative /></div>
              <span className="mt-3 self-start text-micro text-fg-muted">{s.tag}</span>
            </article>
          </motion.li>
        ))}
      </ul>
    </Section>
  );
}
