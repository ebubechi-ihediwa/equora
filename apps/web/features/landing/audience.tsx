import { ArrowUpRight, Check } from 'lucide-react';
import Link from 'next/link';
import { Heading, Illustrative, Section } from './primitives';
import { Reveal } from './reveal';

const chip = 'rounded-pill px-2 py-0.5 text-micro';

function Investors() {
  return (
    <div className="absolute inset-x-5 bottom-0 top-9 rounded-t-[8px] bg-surface-raised p-4 shadow-overlay ring-1 ring-inset ring-border">
      <p className="text-label text-fg-muted">Your holdings</p>
      {([['ASTRA', '20 shares', '240.00'], ['NOVA', '8 shares', '96.00'], ['DUSD', 'balance', '1,664.00']] as const).map(([t, q, v]) => (
        <div key={t} className="mt-2.5 flex items-center justify-between text-body-sm"><span><b className="font-medium">{t}</b> <span className="text-fg-muted">{q}</span></span><span className="num">{v}</span></div>
      ))}
      <div className="mt-3 border-t border-border pt-2.5 text-label text-fg-muted">Read from the ledger</div>
    </div>
  );
}
function Issuers() {
  return (
    <div className="absolute inset-x-5 bottom-0 top-9 rounded-t-[8px] bg-surface-raised p-4 shadow-overlay ring-1 ring-inset ring-border">
      <div className="flex items-center justify-between"><p className="text-body-sm font-medium">Demo Co · DEMO</p><span className={`${chip} bg-brand-tile text-brand`}>Open</span></div>
      <div className="mt-4 h-2 overflow-hidden rounded-pill bg-surface-deep"><div className="h-full w-[62%] rounded-pill bg-brand" /></div>
      <div className="mt-2 flex justify-between text-label text-fg-muted"><span>62% subscribed</span><span className="num">124,000 / 200,000</span></div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-label"><div className="rounded-[4px] bg-surface-deep p-2"><p className="text-fg-muted">Price</p><p className="num font-medium">12.00 DUSD</p></div><div className="rounded-[4px] bg-surface-deep p-2"><p className="text-fg-muted">Closes</p><p className="num font-medium">30 days</p></div></div>
    </div>
  );
}
function Reviewers() {
  return (
    <div className="absolute inset-x-5 bottom-0 top-9 space-y-2 rounded-t-[8px] bg-surface-raised p-4 shadow-overlay ring-1 ring-inset ring-border">
      <p className="text-label text-fg-muted">Review queue</p>
      {([['Investor eligibility', 'G…4KQ2', 'Approved'], ['Offering', 'Demo Co', 'In review'], ['Company', 'Nova Labs', 'In review']] as const).map(([k, v, s]) => (
        <div key={k + v} className="flex items-center justify-between rounded-[4px] bg-surface-deep px-3 py-2 text-label"><span><span className="text-fg-muted">{k}</span> <span className="num">{v}</span></span>
          <span className={`${chip} ${s === 'Approved' ? 'bg-brand-tile text-brand' : 'bg-warning/15 text-warning'}`}>{s === 'Approved' && <Check className="mr-1 inline size-3" aria-hidden />}{s}</span></div>
      ))}
    </div>
  );
}

const CARDS = [
  { title: 'Investors', body: 'Subscribe in a primary offering, then list or buy shares with limit orders. You hold them in your own wallet.', href: '/register', visual: <Investors /> },
  { title: 'Issuers', body: 'Submit a company and an equity offering for review, then watch subscriptions arrive on-chain once it is approved.', href: '/register?role=ISSUER', visual: <Issuers /> },
  { title: 'Reviewers', body: 'Approve companies, offerings and investor eligibility. Approvals reach the token contract and an audit log.', href: '/#trust', visual: <Reviewers /> },
];

export function Audience() {
  return (
    <Section className="pb-24" label="Who Equora is for">
      <Reveal className="mb-[52px] grid gap-6 md:grid-cols-[1.5fr_1fr] md:items-end">
        <Heading lead="Built for everyone in the cap table," rest="from the first subscriber to the reviewer." />
        <p className="max-w-sm text-body text-fg-secondary md:justify-self-end">Start as an investor today. Add an issuer role when you have a company to list; reviewers keep both sides honest.</p>
      </Reveal>
      <div className="grid gap-[14px] md:grid-cols-3">
        {CARDS.map(({ title, body, href, visual }, i) => (
          <Reveal key={title} delay={i * 0.08} className="h-full">
            <article className="group flex h-full flex-col rounded-[10px] bg-surface-card p-[10px] pt-0 ring-1 ring-inset ring-border transition-transform duration-300 [transition-timing-function:cubic-bezier(.23,1,.32,1)] hover:-translate-y-0.5">
              <div className="relative h-[270px] overflow-hidden"><div className="absolute right-3 top-3 z-10"><Illustrative /></div>{visual}</div>
              <div className="rounded-[8px] bg-surface-raised px-5 pb-5 pt-[18px] shadow-[0_1px_2px_rgb(0_0_0/.2),0_10px_24px_-14px_rgb(0_0_0/.6)]">
                <Link href={href} className="flex items-center justify-between text-[19px] font-medium tracking-[-0.02em]">{title}<ArrowUpRight className="size-4 text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden /></Link>
                <p className="mt-2 text-body-sm text-fg-tertiary">{body}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
