import { ArrowUpRight, Check } from 'lucide-react';
import Link from 'next/link';
import { Heading, Section } from './primitives';
import { Reveal } from './reveal';

const chip = 'rounded-pill px-2 py-0.5 text-micro';
/* Each illustration plays a short story while its card is hovered (the card carries the "group" class). Values are illustrative. */
const ease = 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';
const panel = `absolute inset-x-5 bottom-0 top-9 rounded-t-[8px] bg-surface-raised p-4 shadow-overlay ring-1 ring-inset ring-border ${ease} group-hover:top-6`;
/** Two states in one spot: the first fades up and out on hover, the second rises in (optionally after a delay). */
function Swap({ from, to, delay = 0, align = 'left' }: { from: React.ReactNode; to: React.ReactNode; delay?: number; align?: 'left' | 'right' }) {
  const a = align === 'right' ? 'justify-self-end' : '';
  return (
    <span className="inline-grid">
      <span style={{ transitionDelay: `${delay}ms` }} className={`col-start-1 row-start-1 ${a} ${ease} group-hover:-translate-y-1.5 group-hover:opacity-0`}>{from}</span>
      <span style={{ transitionDelay: `${delay}ms` }} className={`col-start-1 row-start-1 ${a} translate-y-1.5 opacity-0 ${ease} group-hover:translate-y-0 group-hover:opacity-100`}>{to}</span>
    </span>
  );
}

function Investors() {
  // On hover: the investor buys 10 more ASTRA, so shares and value go up and the DUSD balance goes down.
  const rows = [['ASTRA', ['20 shares', '30 shares'], ['240.00', '360.00']], ['NOVA', ['8 shares', '8 shares'], ['96.00', '96.00']], ['DUSD', ['balance', 'balance'], ['1,664.00', '1,544.00']]] as const;
  return (
    <div className={panel}>
      <p className="text-label text-fg-muted">Your holdings</p>
      {rows.map(([t, q, v], i) => (
        <div key={t} style={{ transitionDelay: `${i * 70}ms` }} className={`mt-2.5 flex items-center justify-between text-body-sm ${ease} group-hover:translate-x-1`}>
          <span><b className="font-medium">{t}</b> <span className="text-fg-muted"><Swap from={q[0]} to={q[1]} delay={i * 70} /></span></span>
          <span className={`num ${t === 'NOVA' ? '' : 'group-hover:text-brand'} ${ease}`}><Swap from={v[0]} to={v[1]} delay={i * 70} align="right" /></span>
        </div>
      ))}
      <div className="mt-3 flex items-center gap-2 border-t border-border pt-2.5 text-label text-fg-muted"><span className={`size-1.5 rounded-full bg-fg-muted ${ease} group-hover:bg-brand group-hover:shadow-[0_0_0_4px_rgba(167,252,0,0.18)]`} aria-hidden /><Swap from="Read from the ledger" to="Updated from the ledger just now" /></div>
    </div>
  );
}
function Issuers() {
  // On hover: new subscriptions arrive, so the bar fills from 62% to 78% and the numbers follow.
  return (
    <div className={panel}>
      <div className="flex items-center justify-between"><p className="text-body-sm font-medium">Demo Co · DEMO</p><span className={`${chip} bg-brand-tile text-brand ${ease} group-hover:scale-105`}>Open</span></div>
      <div className="mt-4 h-2 overflow-hidden rounded-pill bg-surface-deep"><div className="h-full w-[62%] rounded-pill bg-brand transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-[78%] motion-reduce:transition-none" /></div>
      <div className="mt-2 flex justify-between text-label text-fg-muted"><Swap from="62% subscribed" to="78% subscribed" /><span className="num"><Swap from="124,000 / 200,000" to="156,000 / 200,000" align="right" /></span></div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-label">
        <div className={`rounded-[4px] bg-surface-deep p-2 ${ease} group-hover:-translate-y-0.5`}><p className="text-fg-muted">Price</p><p className="num font-medium">12.00 DUSD</p></div>
        <div style={{ transitionDelay: '80ms' }} className={`rounded-[4px] bg-surface-deep p-2 ${ease} group-hover:-translate-y-0.5`}><p className="text-fg-muted">Closes</p><p className="num font-medium"><Swap from="30 days" to="29 days" delay={80} /></p></div>
      </div>
    </div>
  );
}
function Reviewers() {
  // On hover: the reviewer works down the queue, so the two "In review" rows flip to Approved one after the other.
  const rows = [['Investor eligibility', 'G…4KQ2', true], ['Offering', 'Demo Co', false], ['Company', 'Nova Labs', false]] as const;
  const approved = (
    <span className={`${chip} inline-flex items-center bg-brand-tile text-brand`}><Check className="mr-1 size-3" aria-hidden />Approved</span>
  );
  const review = <span className={`${chip} inline-flex items-center bg-warning/15 text-warning`}>In review</span>;
  return (
    <div className={`${panel} space-y-2`}>
      <p className="text-label text-fg-muted">Review queue</p>
      {rows.map(([k, v, done], i) => (
        <div key={k + v} className="flex items-center justify-between rounded-[4px] bg-surface-deep px-3 py-2 text-label"><span><span className="text-fg-muted">{k}</span> <span className="num">{v}</span></span>
          {done ? approved : <Swap from={review} to={approved} delay={i === 1 ? 150 : 550} align="right" />}
        </div>
      ))}
    </div>
  );
}

const CARDS = [
  { title: 'Investors', body: 'Subscribe in a primary offering, then list or buy shares with limit orders. You hold them in your own wallet.', href: '/register', visual: <Investors /> },
  { title: 'Issuers', body: 'Submit a company and an equity offering, or an open source or community project with supporter tokens. Review comes first, then subscriptions arrive on-chain.', href: '/register?role=ISSUER', visual: <Issuers /> },
  { title: 'Reviewers', body: 'Approve companies, offerings and investor eligibility. Approvals reach the token contract and an audit log.', href: '/#trust', visual: <Reviewers /> },
];

export function Audience() {
  return (
    <Section className="pb-24" label="Who Equora is for">
      <Reveal className="mb-[52px] grid gap-6 md:grid-cols-[1.5fr_1fr] md:items-end">
        <Heading lead="Built for everyone in the cap table," rest="from the first subscriber to the reviewer." />
        <p className="max-w-sm text-body text-fg-secondary md:justify-self-end">Start as an investor today. Add an issuer role when you have a company or project to list; reviewers keep both sides honest.</p>
      </Reveal>
      <div className="grid gap-[14px] md:grid-cols-3">
        {CARDS.map(({ title, body, href, visual }, i) => (
          <Reveal key={title} delay={i * 0.08} className="h-full">
            <article className="group flex h-full flex-col rounded-[10px] bg-surface-card p-[10px] pt-0 ring-1 ring-inset ring-border transition-transform duration-300 [transition-timing-function:cubic-bezier(.23,1,.32,1)] hover:-translate-y-0.5">
              <div className="relative h-[270px] overflow-hidden">{visual}</div>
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
