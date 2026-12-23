import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Section } from './primitives';
import { Reveal } from './reveal';

export function FinalCta() {
  return (
    <Section className="relative overflow-hidden py-24 text-center" label="Get started">
      <div aria-hidden className="pointer-events-none absolute left-[20%] top-[30%] size-72 rounded-full bg-brand/15 blur-[110px]" /><div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 blur-[110px]" />
      <Reveal className="relative flex flex-col items-center gap-6">
        <h2 className="max-w-2xl text-balance text-[clamp(2rem,3.4vw,2.75rem)] font-normal leading-[1.1] tracking-[-0.045em]">Try the whole lifecycle on Testnet.</h2>
        <p className="max-w-md text-body-l text-fg-secondary">Open an account, connect a wallet, subscribe, trade and verify it on the ledger. It takes about ten minutes.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg"><Link href="/register">Get started <ArrowRight aria-hidden /></Link></Button>
          <Button asChild variant="ghost" size="lg"><Link href="/companies">Explore companies</Link></Button>
        </div>
      </Reveal>
    </Section>
  );
}
