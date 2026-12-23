import { KeyRound, ListChecks, ShieldCheck } from 'lucide-react';
import { DemoNotice } from '@/components/shared/demo-notice';
import { Eyebrow, HairCard, Heading, Section } from './primitives';
import { Reveal } from './reveal';

const TILES = [
  { icon: KeyRound, tone: 'from-brand/30 to-brand/5', title: 'Non-custodial', body: 'Your wallet signs every transaction. Equora never holds a private key and cannot move your assets.' },
  { icon: ShieldCheck, tone: 'from-accent/40 to-accent/5', title: 'Rules in the contract', body: 'Eligibility, one-time settlement and atomic swaps are enforced by the contracts, not by a database flag.' },
  { icon: ListChecks, tone: 'from-orange/30 to-orange/5', title: 'Exact and auditable', body: 'Money is integer base units end to end, and sensitive actions are written to an audit log.' },
];

export function Trust() {
  return (
    <Section id="trust" className="py-20" label="Security">
      <Reveal className="mb-10 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div><Eyebrow>Security by design</Eyebrow><Heading lead="Built so nobody has to simply trust us." /></div>
        <p className="text-body text-fg-secondary">Every settlement is checked against the ledger before the app calls it done.</p>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-3">
        {TILES.map(({ icon: Icon, tone, title, body }, i) => (
          <Reveal key={title} delay={i * 0.08} lift>
            <HairCard className="h-full">
              <div className={`flex h-40 items-center justify-center bg-gradient-to-br ${tone}`}><div className="flex size-20 items-center justify-center rounded-pill bg-canvas/60 ring-1 ring-inset ring-white/15 backdrop-blur"><Icon className="size-9 text-fg" aria-hidden /></div></div>
              <div className="p-5"><h3 className="text-[19px] font-medium tracking-[-0.02em]">{title}</h3><p className="mt-2 text-body-sm text-fg-tertiary">{body}</p></div>
            </HairCard>
          </Reveal>
        ))}
      </div>
      <p className="mt-4 text-label text-fg-muted">These are design properties, not certifications. Equora is a hackathon demo and has not been independently audited.</p>

      <Reveal className="mt-16">
        <HairCard className="grid gap-8 p-6 md:grid-cols-2 md:p-10">
          <div>
            <Eyebrow>The demo asset model</Eyebrow>
            <Heading lead="Real mechanics," rest="demonstration assets." className="text-[clamp(1.5rem,2.6vw,2.25rem)] !leading-[1.15]" />
            <p className="mt-4 text-body text-fg-secondary">Company equity tokens are demonstration tokens for fictional companies. DUSD, the “demo dollar”, is minted free by a faucet so you can try the exchange end to end.</p>
            <DemoNotice className="mt-5" compact />
          </div>
          <div className="space-y-3 self-center">
            {[['ASTRA', 'Equity token · restricted', 'On-chain allowlist, minter-only'], ['DUSD', 'Demo dollar · not USDC', 'Free from the faucet, no value']].map(([sym, kind, note]) => (
              <div key={sym} className="flex items-center gap-4 rounded-md bg-surface-deep p-4 ring-1 ring-inset ring-border">
                <span className="flex size-11 items-center justify-center rounded-pill bg-brand-tile text-label font-semibold text-brand">{String(sym).slice(0, 2)}</span>
                <div><p className="text-body font-medium">{sym} <span className="text-fg-muted">· {kind}</span></p><p className="text-label text-fg-muted">{note}</p></div>
              </div>
            ))}
          </div>
        </HairCard>
      </Reveal>
    </Section>
  );
}
