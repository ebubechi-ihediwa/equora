'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import { Heading, Section } from './primitives';

/* Small product mocks. They are decoration: every value is illustrative and hidden from assistive tech. */
const chip = 'rounded-pill px-2 py-0.5 text-micro font-medium';
const Check = () => <span className="flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold leading-none text-on-brand">✓</span>;
const Mini = ({ children }: { children: React.ReactNode }) => <div className="w-[78%] rounded-[10px] bg-surface-card p-4 text-label shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] ring-1 ring-inset ring-border">{children}</div>;
const Line = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => <div className="flex items-center justify-between gap-3 py-1"><span className="text-fg-muted">{k}</span><span className={`num ${strong ? 'text-fg' : 'text-fg-secondary'}`}>{v}</span></div>;

const VISUALS: React.ReactNode[] = [
  <Mini key="1"><p className="text-fg-muted">Subscribe to</p><p className="mb-2 text-body-sm font-medium text-fg">ASTRA Seed</p><Line k="Shares" v="10" /><Line k="Total" v="120.00 DUSD" strong /><div className="mt-3 rounded-[6px] bg-brand py-2 text-center font-medium text-on-brand">Sign and subscribe</div></Mini>,
  <Mini key="2"><div className="mb-2 flex gap-1"><span className={`${chip} bg-brand text-on-brand`}>Buy</span><span className={`${chip} bg-surface-deep text-fg-muted`}>Sell</span></div><Line k="Limit price" v="12.00" /><Line k="Quantity" v="5" /><div className="mt-2 border-t border-border pt-2"><Line k="Reserved" v="60.00 DUSD" strong /></div></Mini>,
  <div key="3" className="flex w-[78%] flex-col items-center gap-2"><div className="flex w-full items-center justify-between rounded-[8px] bg-surface-card px-3 py-2.5 text-label ring-1 ring-inset ring-border"><span className="text-fg-muted">Sell · resting</span><span className="num text-fg">5 @ 12.00</span></div><span className={`${chip} bg-brand text-on-brand`}>Matched</span><div className="flex w-full items-center justify-between rounded-[8px] bg-surface-card px-3 py-2.5 text-label ring-1 ring-inset ring-border"><span className="text-fg-muted">Buy · incoming</span><span className="num text-fg">5 @ 12.00</span></div></div>,
  <div key="4" className="flex w-[78%] flex-col gap-2">{['Buyer wallet', 'Seller wallet'].map((w) => <div key={w} className="flex items-center justify-between rounded-[8px] bg-surface-card px-3 py-3 text-label ring-1 ring-inset ring-border"><span className="text-fg">{w}</span><span className="flex items-center gap-2 text-fg-muted">Approved <Check /></span></div>)}<p className="text-center text-micro text-fg-muted">One settlement, two signatures</p></div>,
  <Mini key="5"><div className="flex items-center justify-between"><div><p className="text-fg-muted">Pays</p><p className="num text-body-sm font-medium text-fg">60.00 DUSD</p></div><span className="text-brand" aria-hidden>⇄</span><div className="text-right"><p className="text-fg-muted">Gets</p><p className="num text-body-sm font-medium text-fg">5 ASTRA</p></div></div><div className="mt-3 flex items-center gap-2 rounded-[6px] bg-surface-deep px-3 py-2 text-fg-secondary"><Check /> Ledger confirmed</div></Mini>,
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
  const by = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * 420, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
      <ul ref={track} className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        {STEPS.map((s, i) => (
          <motion.li key={s.n} className="w-[min(86vw,400px)] shrink-0 snap-start" initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} whileHover={{ y: -4 }}>
            <article className="flex h-full flex-col overflow-hidden rounded-[16px] bg-surface-card ring-1 ring-inset ring-border">
              <div className="relative flex h-[250px] items-center justify-center bg-surface-deep" aria-hidden>
                <span className="num absolute left-5 top-4 text-label font-medium text-brand">{s.n}</span>
                <span className="absolute right-4 top-4 rounded-pill bg-surface-card px-2.5 py-1 text-micro text-fg-muted ring-1 ring-inset ring-border">{s.tag}</span>
                {VISUALS[i]}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-[20px] font-medium tracking-[-0.02em]"><span className="sr-only">Step {s.n}: </span>{s.title}</h3>
                <p className="mt-2 text-body-sm text-fg-tertiary">{s.body}</p>
              </div>
            </article>
          </motion.li>
        ))}
      </ul>
    </Section>
  );
}
