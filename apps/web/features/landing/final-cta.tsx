import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Heading, Section } from './primitives';
import { Reveal } from './reveal';

export function FinalCta() {
  return (
    <Section className="relative overflow-hidden py-24 text-center" label="Get started">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/20 blur-[110px]" />
      <Reveal className="relative flex flex-col items-center gap-6">
        <Heading lead="Try the whole lifecycle on Testnet." className="max-w-2xl" />
        <p className="max-w-md text-body-l text-fg-secondary">Open an account, connect a wallet, subscribe, trade and verify it on the ledger. It takes about ten minutes.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg"><Link href="/register">Get started <ArrowRight aria-hidden /></Link></Button>
          <Button asChild variant="ghost" size="lg"><Link href="/companies">Explore companies</Link></Button>
        </div>
      </Reveal>
    </Section>
  );
}
