import { ArrowUpRight, Check, Lock } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { HairCard, Illustrative, Section } from './primitives';
import { Reveal } from './reveal';

/** Big bento tile: 22px light title top-left, small tinted arrow tile top-right, visual filling the rest of the card. */
function Tile({ title, accent, href, label, className, delay = 0, bg, children }: { title: string; accent?: string; href: string; label: string; className?: string; delay?: number; bg?: string; children: React.ReactNode }) {
  return (
    <Reveal className={cn('h-full', className)} delay={delay} lift>
      <HairCard className="group flex h-full min-h-[26rem] flex-col">
        <div aria-hidden className={cn('pointer-events-none absolute inset-0', bg)} />
        <div className="relative z-10 flex items-start justify-between gap-4 p-[26px]">
          <div className="space-y-2.5"><h3 className="max-w-[22ch] text-[22px] font-normal leading-[1.2] tracking-[-0.02em]">{title} {accent && <span className="text-brand">{accent}</span>}</h3><Illustrative /></div>
          <Link href={href} aria-label={label} className="flex size-[30px] shrink-0 items-center justify-center rounded-sm bg-brand-tile text-brand transition-colors group-hover:bg-brand group-hover:text-on-brand"><ArrowUpRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="relative z-10 flex-1">{children}</div>
      </HairCard>
    </Reveal>
  );
}

const DOTS = '[background-image:radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,transparent,black_30%,black_70%,transparent)] opacity-70';
const STRIPES = '[background-image:repeating-linear-gradient(135deg,transparent_0_14px,var(--color-border)_14px_15px)] opacity-40';
const ARCS = '[background-image:repeating-radial-gradient(circle_at_50%_115%,transparent_0_34px,var(--color-accent)_34px_35px)] opacity-25 [mask-image:linear-gradient(to_bottom,transparent,black_40%)]';

/** A fan of token discs rising in an arc (the equity tokens and the demo dollar). */
const DISCS = ['V', 'N', 'A', '$', 'D', 'E', 'Q', 'U', 'X'];
function TokenArc() {
  return (
    <div aria-hidden className="absolute inset-x-0 top-0 h-[17rem]">
      {DISCS.map((g, i) => {
        const t = i / (DISCS.length - 1);
        const size = 44 + Math.round(Math.sin(t * Math.PI) * 34);
        const tone = i % 3 === 0 ? 'bg-brand-tile text-brand ring-brand/40' : i % 3 === 1 ? 'bg-accent/25 text-accent-300 ring-accent/40' : 'bg-surface-raised text-fg-secondary ring-border';
        return (
          <span key={i} style={{ left: `${6 + t * 82}%`, top: `${150 - Math.sin(t * Math.PI) * 130 - t * 10}px`, width: size, height: size }}
            className={cn('absolute items-center justify-center rounded-full text-[calc(1em+2px)] font-semibold shadow-overlay ring-1 ring-inset', i % 2 ? 'hidden sm:flex' : 'flex', tone)}>{g}</span>
        );
      })}
    </div>
  );
}

const row = 'flex items-center justify-between rounded-sm bg-surface-deep px-4 py-2.5 text-body-sm';

export function Bento() {
  return (
    <Section id="product" className="py-24" label="What Equora does">
      <Reveal className="mb-14">
        <h2 className="max-w-[72rem] text-[clamp(1.9rem,3.6vw,3.25rem)] font-medium leading-[1.08] tracking-[-0.035em]">
          Everything you need to raise and trade equity. <span className="text-fg-muted">Subscribe to offerings, trade in a live order book and settle on-chain, with your wallet signing every step.</span>
        </h2>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-3">
        {/* Row 1: wide + regular */}
        <Tile className="md:col-span-2" title="Subscribe to a primary offering with one signature" href="/companies" label="Explore offerings" bg={DOTS}>
          <TokenArc />
          <div className="absolute inset-x-0 bottom-0 mx-auto w-[min(34rem,88%)] translate-y-3 rounded-t-card bg-surface-raised p-5 shadow-overlay ring-1 ring-inset ring-border">
            <div className="flex items-center justify-between text-label text-fg-muted"><span>Sample offering · Demo Co</span><span className="rounded-pill bg-brand-tile px-2 py-0.5 text-micro text-brand">Open</span></div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center text-label"><div className="rounded-sm bg-surface-deep py-2"><p className="text-fg-muted">Price</p><p className="num font-medium">12.00 DUSD</p></div><div className="rounded-sm bg-surface-deep py-2"><p className="text-fg-muted">Shares</p><p className="num font-medium">20</p></div><div className="rounded-sm bg-surface-deep py-2"><p className="text-fg-muted">Total</p><p className="num font-medium">240.00 DUSD</p></div></div>
            <div className="mt-3 rounded-sm bg-brand py-2.5 text-center text-body-sm font-medium text-on-brand">Sign in your wallet</div>
          </div>
        </Tile>
        <Tile delay={0.07} title="A real order book" accent="you can read" href="/markets" label="See markets" bg={ARCS}>
          <div className="absolute inset-x-6 top-4 space-y-1.5">
            {[['13.00', '40'], ['12.50', '15']].map(([p, q]) => <div key={p} className={row}><span className="num text-danger-fg">{p}</span><span className="num text-fg-muted">{q}</span></div>)}
            <div className="py-1.5 text-center text-label text-fg-muted">Last settled 12.00</div>
            {[['11.50', '25'], ['11.00', '60'], ['10.50', '120']].map(([p, q]) => <div key={p} className={row}><span className="num text-brand">{p}</span><span className="num text-fg-muted">{q}</span></div>)}
          </div>
        </Tile>

        {/* Row 2: three equal */}
        <Tile delay={0.05} title="Your wallet signs." accent="Always." href="#trust" label="How custody works" bg={STRIPES}>
          <div className="absolute inset-x-6 bottom-0 translate-y-5 rounded-t-card bg-surface-raised p-5 shadow-overlay ring-1 ring-inset ring-border">
            <div className="flex items-center gap-2 text-label text-fg-muted"><Lock className="size-3.5" aria-hidden /> Signature request</div>
            <p className="mt-3 text-body-sm">Authorise settlement of <span className="num font-medium">5 DEMO</span> for <span className="num font-medium">60.00 DUSD</span></p>
            <p className="mt-1 text-label text-fg-muted">Equora never sees your key.</p>
            <div className="mt-4 flex gap-2"><span className="flex-1 rounded-sm bg-surface-deep py-2 text-center text-label">Reject</span><span className="flex-1 rounded-sm bg-fg py-2 text-center text-label font-medium text-on-brand">Sign</span></div>
          </div>
        </Tile>
        <Tile delay={0.1} title="Atomic, two-party settlement" href="#how" label="See the lifecycle" bg={ARCS}>
          <div className="absolute inset-y-0 left-6 right-0 top-6 rounded-tl-card bg-surface-raised p-5 shadow-overlay ring-1 ring-inset ring-border">
            <p className="text-label text-fg-muted">Trade · 5 DEMO @ 12.00</p>
            <ol className="mt-4 space-y-3.5">
              {[['Matched', 'Nothing has moved yet'], ['Both parties sign', 'Each signs only their own part'], ['Settled', 'The ledger confirms, or nothing happens']].map(([t, d], i) => (
                <li key={t} className="flex gap-3"><span className="num flex size-6 shrink-0 items-center justify-center rounded-pill bg-brand-tile text-label text-brand">{i + 1}</span><div><p className="text-body-sm font-medium">{t}</p><p className="text-label text-fg-muted">{d}</p></div></li>
              ))}
            </ol>
          </div>
        </Tile>
        <Tile delay={0.15} title="Eligibility enforced" accent="on-chain" href="#contracts" label="Read the token contract">
          <div aria-hidden className="absolute inset-0">
            {[[16, 20, 36], [44, 12, 50], [74, 22, 38], [8, 44, 28], [32, 40, 60], [62, 44, 54], [86, 50, 30], [20, 62, 30], [50, 64, 36], [78, 66, 28]].map(([x, y, s], i) => (
              <span key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, opacity: 0.45 + ((s ?? 40) / 64) * 0.55 }}
                className={cn('absolute flex items-center justify-center rounded-full ring-1 ring-inset', i % 4 === 3 ? 'bg-warning/15 text-warning ring-warning/30' : 'bg-brand-tile text-brand ring-brand/30')}>{i % 4 === 3 ? '…' : <Check className="size-1/2" aria-hidden />}</span>
            ))}
          </div>
          <p className="absolute inset-x-6 bottom-6 text-label text-fg-muted">Only approved wallets can hold the token. The contract refuses every other transfer.</p>
        </Tile>
      </div>
    </Section>
  );
}
