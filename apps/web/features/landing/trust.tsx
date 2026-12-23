import { ShieldCheck } from 'lucide-react';
import { DemoNotice } from '@/components/shared/demo-notice';
import { useId } from 'react';
import { Eyebrow, HairCard, Heading, Section } from './primitives';
import { Reveal } from './reveal';

const TILES = [
  { word: 'KEYS', ring: 'NON-CUSTODIAL · YOUR WALLET SIGNS · ', tone: 'from-brand/45 to-brand/10', title: 'Non-custodial', body: 'Your wallet signs every transaction. Equora never holds a private key and cannot move your assets.' },
  { word: 'RULES', ring: 'ENFORCED IN THE CONTRACT · ONE-TIME SETTLEMENT · ', tone: 'from-accent/50 to-accent/10', title: 'Rules in the contract', body: 'Eligibility, one-time settlement and atomic swaps are enforced by the contracts, not by a database flag.' },
  { word: 'EXACT', ring: 'INTEGER BASE UNITS · AUDIT LOG · ', tone: 'from-orange/45 to-orange/10', title: 'Exact and auditable', body: 'Money is integer base units end to end, and sensitive actions are written to an audit log.' },
] as const;

function Medallion({ word, ring }: { word: string; ring: string }) {
  const id = useId();
  return (
    <div className="coin coin-silver coin-static flex size-[150px] items-center justify-center rounded-full" aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <defs><path id={id} d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" /></defs>
        <text className="medallion-ring"><textPath href={`#${id}`}>{ring}</textPath></text>
      </svg>
      <span className="relative text-[15px] font-bold tracking-[0.2em] text-[var(--ink)]">{word}</span>
    </div>
  );
}

export function Trust() {
  return (
    <Section id="trust" className="py-20" label="Security">
      <Reveal className="mb-10 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div><Eyebrow><ShieldCheck className="mr-1.5 inline size-3.5" aria-hidden />Security by design</Eyebrow><Heading lead="Built so nobody has to simply trust us." /></div>
        <p className="text-body text-fg-secondary">Every settlement is checked against the ledger before the app calls it done.</p>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-3">
        {TILES.map(({ word, ring, tone, title, body }, i) => (
          <Reveal key={title} delay={i * 0.08} lift>
            <HairCard className="h-full">
              <div className={`m-2 flex h-[250px] items-center justify-center rounded-[4px] bg-gradient-to-br ${tone}`}><Medallion word={word} ring={ring} /></div>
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
