'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import { Heading, Section } from './primitives';

/* Small product mocks. They are decoration: every value is illustrative and hidden from assistive tech.
   Each one plays a short animation while its card is hovered (the card carries the "group" class). */
const chip = 'rounded-pill px-2 py-0.5 text-micro font-medium';
const ease = 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';
const Mini = ({ children }: { children: React.ReactNode }) => <div className={`w-[78%] rounded-[10px] bg-surface-card p-4 text-label shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] ring-1 ring-inset ring-border ${ease} group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)]`}>{children}</div>;
const Line = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => <div className="flex items-center justify-between gap-3 py-1"><span className="text-fg-muted">{k}</span><span className={`num ${strong ? 'text-fg' : 'text-fg-secondary'}`}>{v}</span></div>;
/** Two states stacked in one spot: the first fades up and out on hover while the second rises in. */
const Swap = ({ from, to, className = '' }: { from: React.ReactNode; to: React.ReactNode; className?: string }) => (
  <span className={`grid ${className}`}>
    <span className={`col-start-1 row-start-1 ${ease} group-hover:-translate-y-2 group-hover:opacity-0`}>{from}</span>
    <span className={`col-start-1 row-start-1 translate-y-2 opacity-0 ${ease} group-hover:translate-y-0 group-hover:opacity-100`}>{to}</span>
  </span>
);
const Check = ({ delay = 0 }: { delay?: number }) => (
  <span style={{ transitionDelay: `${delay}ms` }} className={`flex size-4 scale-0 items-center justify-center rounded-full bg-brand text-[10px] font-bold leading-none text-on-brand ${ease} group-hover:scale-100`}>✓</span>
);

const VISUALS: React.ReactNode[] = [
  <Mini key="1">
    <p className="text-fg-muted">Subscribe to</p><p className="mb-2 text-body-sm font-medium text-fg">ASTRA Seed</p>
    <Line k="Shares" v="10" />
    <div className="flex items-center justify-between gap-3 py-1"><span className="text-fg-muted">Total</span><span className="num text-fg">120.00 DUSD</span></div>
    <div className={`mt-3 rounded-[6px] bg-brand py-2 text-center font-medium text-on-brand ${ease} group-hover:scale-[0.97] group-hover:bg-brand-300`}><Swap from="Sign and subscribe" to="Subscribed ✓" /></div>
  </Mini>,
  <Mini key="2">
    <div className="relative mb-2 flex w-fit gap-1"><span className={`${chip} bg-brand text-on-brand ${ease} group-hover:bg-surface-deep group-hover:text-fg-muted`}>Buy</span><span className={`${chip} bg-surface-deep text-fg-muted ${ease} group-hover:bg-brand group-hover:text-on-brand`}>Sell</span></div>
    <Line k="Limit price" v="12.00" /><Line k="Quantity" v="5" />
    <div className="mt-2 border-t border-border pt-2">
      <div className="flex items-center justify-between gap-3 py-1"><span className="text-fg-muted"><Swap from="Reserved" to="Shares held" /></span><span className={`num text-fg ${ease} group-hover:text-brand`}><Swap from="60.00 DUSD" to="5 ASTRA" /></span></div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-deep"><div className={`h-full w-0 rounded-full bg-brand ${ease} duration-1000 group-hover:w-full`} /></div>
    </div>
  </Mini>,
  <div key="3" className="flex w-[78%] flex-col items-center gap-2">
    <div className={`flex w-full items-center justify-between rounded-[8px] bg-surface-card px-3 py-2.5 text-label ring-1 ring-inset ring-border ${ease} group-hover:translate-y-2`}><span className="text-fg-muted">Sell · resting</span><span className="num text-fg">5 @ 12.00</span></div>
    <span className={`${chip} relative bg-brand text-on-brand ${ease} group-hover:scale-110 group-hover:shadow-[0_0_0_6px_rgba(167,252,0,0.18)]`}>Matched</span>
    <div className={`flex w-full items-center justify-between rounded-[8px] bg-surface-card px-3 py-2.5 text-label ring-1 ring-inset ring-border ${ease} group-hover:-translate-y-2`}><span className="text-fg-muted">Buy · incoming</span><span className="num text-fg">5 @ 12.00</span></div>
  </div>,
  <div key="4" className="flex w-[78%] flex-col gap-2">
    {[['Buyer wallet', 0], ['Seller wallet', 350]].map(([w, d]) => (
      <div key={w} className="flex items-center justify-between rounded-[8px] bg-surface-card px-3 py-3 text-label ring-1 ring-inset ring-border">
        <span className="text-fg">{w}</span>
        <span className="flex items-center gap-2 text-fg-muted"><span style={{ transitionDelay: `${d}ms` }} className={`${ease} group-hover:text-fg-secondary`}><Swap from="Waiting" to="Approved" /></span><Check delay={Number(d) + 150} /></span>
      </div>
    ))}
    <p className="text-center text-micro text-fg-muted">One settlement, two signatures</p>
  </div>,
  <Mini key="5">
    <div className="flex items-center justify-between">
      <div><p className="text-fg-muted">Pays</p><p className="num text-body-sm font-medium text-fg">60.00 DUSD</p></div>
      <span className={`text-brand ${ease} duration-700 group-hover:rotate-180`} aria-hidden>⇄</span>
      <div className="text-right"><p className="text-fg-muted">Gets</p><p className="num text-body-sm font-medium text-fg">5 ASTRA</p></div>
    </div>
    <div className="mt-3 flex items-center gap-2 rounded-[6px] bg-surface-deep px-3 py-2 text-fg-secondary"><span className={`flex size-4 items-center justify-center rounded-full ${ease} bg-surface-raised text-[10px] text-fg-muted group-hover:bg-brand group-hover:text-on-brand`}>✓</span><Swap from="Confirming on the ledger…" to="Ledger confirmed" /></div>
  </Mini>,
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
    <Section id="how" className="overflow-x-clip pb-20" label="How a trade works">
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
      <ul ref={track} className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:mx-0 sm:px-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STEPS.map((s, i) => (
          <motion.li key={s.n} className="w-[min(86vw,400px)] shrink-0 snap-start" initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} whileHover={{ y: -4 }}>
            <article className="group relative flex h-full flex-col overflow-hidden rounded-[16px] bg-surface-card ring-1 ring-inset ring-border">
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
