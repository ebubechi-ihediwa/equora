import { Building2, ShieldCheck, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { HairCard, Heading, Section } from './primitives';
import { Reveal } from './reveal';

const CARDS = [
  { icon: TrendingUp, title: 'Investors', body: 'Subscribe in a primary offering, then list or buy shares in the secondary market with limit orders. You hold the shares in your own wallet.', cta: 'Start investing', href: '/register' },
  { icon: Building2, title: 'Issuers', body: 'Create a company profile, submit an equity offering for review and watch subscriptions arrive on-chain once it is approved.', cta: 'List your company', href: '/register?role=ISSUER' },
  { icon: ShieldCheck, title: 'Reviewers', body: 'Admins approve companies, offerings and investor eligibility. Approvals are written to the token contract and to an audit log.', cta: 'See how review works', href: '#trust' },
];

export function Audience() {
  return (
    <Section className="pb-20" label="Who Equora is for">
      <Reveal className="mb-10 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <Heading lead="Built for everyone in the cap table," rest="from the first subscriber to the reviewer." />
        <p className="text-body text-fg-secondary">Start as an investor today. Add an issuer role when you have a company to list; reviewers keep both sides honest.</p>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-3">
        {CARDS.map(({ icon: Icon, title, body, cta, href }, i) => (
          <Reveal key={title} delay={i * 0.08} lift>
            <HairCard className="flex h-full flex-col rounded-[10px]">
              <div className="flex h-36 items-center justify-center bg-surface-deep"><div className="flex size-14 items-center justify-center rounded-lg bg-brand-tile text-brand"><Icon className="size-7" aria-hidden /></div></div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <h3 className="text-[19px] font-medium tracking-[-0.02em]">{title}</h3>
                <p className="flex-1 text-body-sm text-fg-tertiary">{body}</p>
                <Link href={href} className="pt-2 text-label text-brand hover:underline">{cta} →</Link>
              </div>
            </HairCard>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
