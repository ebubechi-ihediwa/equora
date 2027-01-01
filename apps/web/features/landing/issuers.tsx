import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Section } from './primitives';
import { Reveal } from './reveal';

const ROWS = [['Founders', '6,000,000', '60.0%'], ['Employee pool', '1,000,000', '10.0%'], ['Primary offering', '200,000', '2.0%'], ['Unissued', '2,800,000', '28.0%']] as const;

export function Issuers() {
  return (
    <Section className="py-20" label="Equora for issuers">
      <Reveal>
        <p className="text-label text-fg-muted">Equora for issuers</p>
        <h2 className="mt-4 max-w-4xl text-balance text-[clamp(2rem,3.6vw,3.25rem)] font-normal leading-[1.1] tracking-[-0.045em]">Raise from a primary offering, then let your shares trade, <span className="text-fg-muted">with the cap table on the ledger.</span></h2>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild size="lg"><Link href="/register?role=ISSUER">List your company</Link></Button>
          <Button asChild size="lg" variant="secondary"><Link href="/register?role=ISSUER">List an open source project</Link></Button>
        </div>
      </Reveal>
      <Reveal className="mt-10">
        <div className="rounded-[10px] bg-surface-card p-6 ring-1 ring-inset ring-border md:p-8">
          <p className="text-label text-brand">Open source and community projects</p>
          <h3 className="mt-3 max-w-3xl text-balance text-[clamp(1.4rem,2.2vw,2rem)] font-normal leading-[1.15] tracking-[-0.03em]">Not a company? You can still be seen, believed in and backed.</h3>
          <p className="mt-3 max-w-3xl text-body text-fg-secondary">Projects raise with <span className="text-fg">supporter tokens</span>. Funds go straight to the project&apos;s own Stellar account, and supporters can trade their tokens with each other. A supporter token is not equity: it gives no ownership, no vote, no income and no financial return.</p>
          <Link href="/companies/stellar-toolkit" className="mt-4 inline-block text-body-sm font-medium text-brand underline-offset-4 hover:underline">See an example project</Link>
        </div>
      </Reveal>
      <Reveal className="mt-12">
        <div className="relative overflow-hidden rounded-[10px] bg-surface-card p-6 ring-1 ring-inset ring-border md:p-10">
          <p className="text-body font-medium">Demo Co · cap table</p>
          <div className="mt-6 divide-y divide-border">
            {ROWS.map(([k, q, pct]) => (
              <div key={k} className="grid grid-cols-[1fr_auto_4rem] items-center gap-4 py-3 text-body-sm">
                <span>{k}</span><span className="num text-fg-secondary">{q}</span><span className="num text-right text-fg-muted">{pct}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex h-2 overflow-hidden rounded-pill bg-surface-deep"><i className="w-[60%] bg-brand" /><i className="w-[10%] bg-accent" /><i className="w-[2%] bg-orange" /></div>
        </div>
      </Reveal>
    </Section>
  );
}
