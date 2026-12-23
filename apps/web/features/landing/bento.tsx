import { ArrowUpRight, Check, Lock } from 'lucide-react';
import Link from 'next/link';
import { Eyebrow, HairCard, Heading, Illustrative, Section } from './primitives';
import { Reveal } from './reveal';

function Tile({ title, href, cta, className, delay = 0, children }: { title: string; href: string; cta: string; className?: string; delay?: number; children: React.ReactNode }) {
  return (
    <Reveal className={className} delay={delay} lift>
      <HairCard className="flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[19px] font-medium leading-6 tracking-[-0.02em]">{title}</h3>
          <Link href={href} aria-label={cta} className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-brand-tile text-brand hover:bg-brand hover:text-on-brand"><ArrowUpRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="mt-5 flex-1">{children}</div>
        <Link href={href} className="mt-5 text-label text-fg-tertiary hover:text-fg">{cta} →</Link>
      </HairCard>
    </Reveal>
  );
}

const row = 'flex items-center justify-between rounded-sm bg-surface-deep px-3 py-2 text-label';

export function Bento() {
  return (
    <Section id="product" className="py-20" label="What Equora does">
      <Reveal className="mb-12 max-w-3xl">
        <Eyebrow>The platform</Eyebrow>
        <Heading lead="Everything you need to raise and trade equity." rest="Offerings, an order book and on-chain settlement." />
      </Reveal>
      <div className="grid gap-4 md:grid-cols-3">
        <Tile delay={0} className="md:col-span-2" title="Subscribe to a primary offering with one signature" href="/companies" cta="Explore offerings">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md bg-surface-deep p-4 ring-1 ring-inset ring-border">
              <div className="mb-3 flex items-center justify-between"><span className="text-label text-fg-muted">Sample offering</span><Illustrative /></div>
              <p className="text-body font-medium">Demo Co · <span className="text-brand">DEMO</span></p>
              <dl className="mt-3 space-y-1.5 text-label"><div className="flex justify-between"><dt className="text-fg-muted">Price</dt><dd className="num">12.00 DUSD</dd></div><div className="flex justify-between"><dt className="text-fg-muted">Shares</dt><dd className="num">20</dd></div><div className="flex justify-between border-t border-border pt-1.5"><dt className="text-fg-muted">Total</dt><dd className="num font-medium">240.00 DUSD</dd></div></dl>
              <div className="mt-4 rounded-md bg-brand py-2 text-center text-body-sm font-medium text-on-brand">Sign in your wallet</div>
            </div>
            <ul className="space-y-2 self-center text-body-sm text-fg-secondary">
              {['Eligibility is checked before you pay', 'The offering contract pulls DUSD and mints shares in one step', 'You see the confirmed balance read from the ledger'].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{t}</li>)}
            </ul>
          </div>
        </Tile>
        <Tile delay={0.07} title="A real order book" href="/markets" cta="See markets">
          <div className="space-y-1.5"><div className="mb-1 flex justify-end"><Illustrative /></div>
            {[['13.00', '40'], ['12.50', '15']].map(([p, q]) => <div key={p} className={row}><span className="num text-danger-fg">{p}</span><span className="num text-fg-muted">{q}</span></div>)}
            <div className="py-1 text-center text-label text-fg-muted">Last settled 12.00</div>
            {[['11.50', '25'], ['11.00', '60']].map(([p, q]) => <div key={p} className={row}><span className="num text-brand">{p}</span><span className="num text-fg-muted">{q}</span></div>)}
          </div>
        </Tile>
        <Tile delay={0.14} title="Your wallet signs. Always." href="#trust" cta="How custody works">
          <div className="rounded-md bg-surface-deep p-4 ring-1 ring-inset ring-border">
            <div className="flex items-center gap-2 text-label text-fg-muted"><Lock className="size-3.5" aria-hidden /> Signature request <Illustrative /></div>
            <p className="mt-3 text-body-sm">Authorise settlement of <span className="num font-medium">5 DEMO</span> for <span className="num font-medium">60.00 DUSD</span></p>
            <p className="mt-1 text-label text-fg-muted">Equora never sees your key.</p>
            <div className="mt-3 flex gap-2"><span className="flex-1 rounded-sm bg-surface-raised py-1.5 text-center text-label">Reject</span><span className="flex-1 rounded-sm bg-fg py-1.5 text-center text-label font-medium text-on-brand">Sign</span></div>
          </div>
        </Tile>
        <Tile delay={0.21000000000000002} title="Atomic, two-party settlement" href="#how" cta="See the lifecycle">
          <ol className="space-y-2">
            {[['Matched', 'Nothing has moved yet'], ['Both parties sign', 'Each signs only their own part'], ['Settled', 'Ledger confirms, or nothing happens']].map(([t, d], i) => (
              <li key={t} className="flex gap-3"><span className="num flex size-6 shrink-0 items-center justify-center rounded-pill bg-brand-tile text-label text-brand">{i + 1}</span><div><p className="text-body-sm font-medium">{t}</p><p className="text-label text-fg-muted">{d}</p></div></li>
            ))}
          </ol>
        </Tile>
        <Tile delay={0.28} title="Eligibility enforced on-chain" href="#contracts" cta="Read the token contract">
          <div className="space-y-1.5"><div className="mb-1 flex justify-end"><Illustrative /></div>
            {[['G…4KQ2', 'Approved', true], ['G…R7TM', 'Approved', true], ['G…LP93', 'Pending', false]].map(([a, s, ok]) => (
              <div key={String(a)} className={row}><span className="num text-fg-secondary">{a}</span><span className={ok ? 'text-brand' : 'text-warning'}>{s}</span></div>
            ))}
            <p className="pt-1 text-label text-fg-muted">The token contract refuses transfers to wallets that are not on the list.</p>
          </div>
        </Tile>
      </div>
    </Section>
  );
}
