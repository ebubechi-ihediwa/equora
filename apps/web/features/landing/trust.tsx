import { Check, ShieldCheck } from 'lucide-react';
import { useId } from 'react';
import { Eyebrow, HairCard, Heading, Section } from './primitives';
import { Reveal } from './reveal';

const TILES = [
  { word: 'KEYS', ring: 'NON-CUSTODIAL · YOUR WALLET SIGNS · ', tone: 'from-brand/45 to-brand/10', proof: 'Signed in your wallet', title: 'Non-custodial', body: 'Your wallet signs every transaction. Equora never holds a private key and cannot move your assets.' },
  { word: 'RULES', ring: 'ENFORCED IN THE CONTRACT · ONE-TIME SETTLEMENT · ', tone: 'from-accent/50 to-accent/10', proof: 'Checked by the contract', title: 'Rules in the contract', body: 'Eligibility, one-time settlement and atomic swaps are enforced by the contracts, not by a database flag.' },
  { word: 'EXACT', ring: 'INTEGER BASE UNITS · AUDIT LOG · ', tone: 'from-orange/45 to-orange/10', proof: 'Logged to the audit trail', title: 'Exact and auditable', body: 'Money is integer base units end to end, and sensitive actions are written to an audit log.' },
] as const;

function Medallion({ word, ring }: { word: string; ring: string }) {
  const id = useId();
  return (
    <div className="coin coin-silver coin-static flex size-[150px] items-center justify-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-3 group-hover:scale-[1.07] motion-reduce:transition-none" aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-[spin_16s_linear_infinite] [animation-play-state:paused] group-hover:[animation-play-state:running] motion-reduce:animate-none">
        <defs><path id={id} d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" /></defs>
        <text className="medallion-ring"><textPath href={`#${id}`}>{ring}</textPath></text>
      </svg>
      <span className="relative text-[15px] font-bold tracking-[0.2em] text-[var(--ink)] transition-[letter-spacing] duration-500 group-hover:tracking-[0.3em] motion-reduce:transition-none">{word}</span>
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
        {TILES.map(({ word, ring, tone, proof, title, body }, i) => (
          <Reveal key={title} delay={i * 0.08} lift>
            <HairCard className="group h-full">
              <div className={`relative m-2 flex h-[250px] items-center justify-center overflow-hidden rounded-[4px] bg-gradient-to-br ${tone}`}>
                <Medallion word={word} ring={ring} />
                <span className="absolute bottom-3 left-1/2 flex -translate-x-1/2 translate-y-3 items-center gap-1.5 whitespace-nowrap rounded-pill bg-surface-card px-3 py-1.5 text-label opacity-0 shadow-overlay ring-1 ring-inset ring-border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none" aria-hidden><span className="flex size-4 items-center justify-center rounded-full bg-brand text-on-brand"><Check className="size-2.5" strokeWidth={3} /></span>{proof}</span>
              </div>
              <div className="p-5"><h3 className="text-[19px] font-medium tracking-[-0.02em]">{title}</h3><p className="mt-2 text-body-sm text-fg-tertiary">{body}</p></div>
            </HairCard>
          </Reveal>
        ))}
      </div>
      <p className="mt-4 text-label text-fg-muted">These are design properties, not certifications. Equora is a hackathon demo and has not been independently audited.</p>

    </Section>
  );
}
