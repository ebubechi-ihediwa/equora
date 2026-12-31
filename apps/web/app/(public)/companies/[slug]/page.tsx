'use client';
import { assetWords, type AssetWords } from '@equora/shared';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Avatar, StatusPill } from '@/components/shared/listing';
import { Accordion } from '@/components/shared/detail';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { cn } from '@/lib/utils';
import { expertContract } from '@/features/landing/chain';
import { date, dusd, pct, shares } from '@/features/market/format';
import { fundedPercent } from '@/features/market/offering-list';
import { profileNav, ProfileSections } from '@/features/companies/profile-sections';
import { useGetCompanyQuery, type CompanyDetail, type OfferingDto } from '@/features/market/market-api';

const BASE_SECTIONS: [string, string][] = [['overview', 'Overview'], ['offerings', 'Offerings'], ['risks', 'Risks'], ['controls', 'Controls'], ['contracts', 'Smart contracts']];

const faq = (w: AssetWords) => [
  { q: `What is an Equora ${w.tokenKind.toLowerCase()}?`, a: w.entity === 'Project' ? 'A way to back a project and be seen as one of its supporters, recorded on Stellar Testnet. It is not equity: it gives no ownership, no vote and no income, and it has no monetary value here. It has an on-chain allowlist and minter-only issuance.' : `A demonstration token for ${w.entity === 'Asset' ? 'a demo asset' : 'a fictional company'} on Stellar Testnet. It has an on-chain allowlist and minter-only issuance. It confers no legal ownership${w.entity === 'Asset' ? ' and is not backed by the real asset' : ''}.` },
  { q: 'How does a subscription work?', a: `You sign one transaction in your own wallet. The offering contract moves DUSD to the issuer${w.entity === 'Project' ? '’s payout account' : ''} and mints the ${w.units} to you in the same call.` },
  { q: `Who can hold these ${w.units}?`, a: 'Only wallets approved as eligible demo investors. The check is enforced by the token contract, not by a database flag.' },
];

const h2 = 'text-[20px] font-semibold leading-[1.5] text-fg';
const SECTION = 'scroll-mt-32 px-0 py-12';

function Figure({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5"><dt className="text-[14px] leading-[1.4] text-fg-muted">{label}</dt><dd className="num text-[24px] font-semibold leading-[1.4] tracking-[-0.01em]">{value}</dd></div>;
}

/** The 400px side panel: a 4px-padded shell, a 156px card with the offering terms, and a full-width CTA. */
function InvestPanel({ o, w }: { o: OfferingDto | undefined; w: AssetWords }) {
  const funded = o ? fundedPercent(o) : 0;
  return (
    <aside aria-label="Subscribe" className="w-full lg:w-[400px] lg:shrink-0">
      <div className="rounded-[10px] bg-surface-raised p-1">
        <div className="flex h-11 items-center rounded-[8px] bg-surface-card px-3 text-[16px] font-medium">{o ? (o.status === 'OPEN' ? 'Subscribe' : 'Offering') : 'Subscribe'}</div>
        <div className="mt-1 rounded-[8px] bg-surface-card p-4">
          {o ? (
            <>
              <p className="text-label text-fg-muted">{w.priceLabel.replace(' / ', ' per ')}</p>
              <p className="num mt-1 text-[28px] font-medium leading-none tracking-[-0.02em]">{dusd(o.pricePerShare)}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-label">
                <div><dt className="text-fg-muted">{w.offered}</dt><dd className="num font-medium text-fg">{w.showEquityPct ? pct(o.equityBps) : `${shares(o.totalShares)} tokens`}</dd></div>
                <div><dt className="text-fg-muted">Closes</dt><dd className="num font-medium text-fg">{date(o.endDate)}</dd></div>
              </dl>
              <div className="mt-4 h-1.5 overflow-hidden rounded-pill bg-surface-deep" role="progressbar" aria-valuenow={funded} aria-valuemin={0} aria-valuemax={100} aria-label={`${funded}% subscribed`}><div className="h-full rounded-pill bg-brand" style={{ width: `${funded}%` }} /></div>
              <p className="num mt-2 text-label text-fg-muted">{shares(o.availableShares)} of {shares(o.totalShares)} {w.units} available</p>
            </>
          ) : <p className="text-body-sm text-fg-tertiary">This {w.entity.toLowerCase()} has no public offering yet.</p>}
        </div>
      </div>
      {o ? <Link href={`/offerings/${o.id}`} className="mt-3 flex h-[47px] w-full items-center justify-center rounded-[10px] bg-brand text-[18px] font-medium text-on-brand transition-colors hover:bg-brand-shade-1">{o.status === 'OPEN' ? 'Subscribe' : 'View offering'}</Link>
        : <Link href="/companies" className="mt-3 flex h-[47px] w-full items-center justify-center rounded-[10px] bg-surface-raised text-[18px] font-medium ring-1 ring-inset ring-border">All {w.entities.toLowerCase()}</Link>}
    </aside>
  );
}

function Detail({ c }: { c: CompanyDetail }) {
  const w = assetWords(c.assetClass);
  const featured = c.offerings.find((o) => o.status === 'OPEN') ?? c.offerings[0];
  const facts: [string, React.ReactNode][] = [
    [w.valuation, c.valuation ? dusd(c.valuation, 0) : w.entity === 'Project' && featured ? dusd(featured.offeringTarget, 0) : '—'], [w.showStage ? 'Stage' : 'Type', c.stage], ['Sector', c.sector],
    ['Ecosystem', c.ecosystem ?? 'Stellar'], ...(w.showFounded ? ([['Founded', c.foundedYear ?? '—']] as [string, React.ReactNode][]) : []), ['Status', 'Listed'],
  ];
  return (
    <>
      <div className="flex flex-col gap-16 pb-8 pt-10 lg:flex-row lg:gap-16">
        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[14px] text-fg-muted">
            <Link href="/companies" className="rounded-[2px] text-fg-secondary underline underline-offset-2 hover:text-fg">Companies</Link><span aria-hidden>/</span>
            <span className="flex items-center gap-1.5 text-fg"><Avatar name={c.name} src={c.logoUrl} />{c.name}</span>
          </nav>
          <div className="mt-4 flex items-start gap-3">
            <h1 className="text-balance text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.2] tracking-[-0.5px]">{c.name}</h1>
          </div>
          <dl className="mt-8 flex flex-wrap gap-x-11 gap-y-5">
            <Figure label={`${w.valuation} (DUSD)`} value={c.valuation ? dusd(c.valuation, 0).replace(' DUSD', '') : w.entity === 'Project' && featured ? dusd(featured.offeringTarget, 0).replace(' DUSD', '') : '—'} />
            <Figure label={w.showStage ? 'Stage' : 'Type'} value={c.stage} />
            <Figure label="Sector" value={c.sector} />
            {featured && <Figure label="Offering price" value={dusd(featured.pricePerShare)} />}
          </dl>
        </div>
        <InvestPanel o={featured} w={w} />
      </div>

      <div className="sticky top-16 z-[15] -mx-[clamp(20px,3vw,40px)] border-b border-border bg-canvas/95 px-[clamp(20px,3vw,40px)] backdrop-blur" role="navigation" aria-label="On this page">
        <div className="flex overflow-x-auto [scrollbar-width:none]">
          {[BASE_SECTIONS[0]!, ...profileNav(c.profile), ...BASE_SECTIONS.slice(1)].map(([id, label], i) => <a key={id} href={`#${id}`} className={cn('shrink-0 border-b-[3px] border-transparent px-[18px] pb-[11px] pt-3.5 text-[14px] font-medium transition-colors', i === 0 ? 'text-fg' : 'text-fg-muted hover:text-fg')}>{label}</a>)}
        </div>
      </div>

      <section id="overview" className={SECTION}>
        <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
          <div className="space-y-8">
            <div><h2 className={h2}>Overview</h2><p className="mt-3 max-w-3xl text-body text-fg-secondary">{c.description}</p></div>
            {w.entity === 'Project' && c.profile?.tokenPromise && (
              <div className="rounded-[12px] bg-surface-card p-5 ring-1 ring-inset ring-border">
                <h3 className={h2}>What a supporter token is, and is not</h3>
                <p className="mt-2 text-body text-fg-secondary">{c.profile.tokenPromise}</p>
                <p className="mt-3 text-label text-fg-muted">Supporter tokens are not equity. They give no ownership of the project and no financial return.</p>
              </div>
            )}
            <div>
              <h3 className={h2}>{w.aboutFacts}</h3>
              <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] bg-border ring-1 ring-inset ring-border md:grid-cols-3">
                {facts.map(([k, v]) => <div key={k} className="bg-surface-card p-5"><dt className="text-[14px] text-fg-muted">{k}</dt><dd className="num mt-1 text-[22px] font-semibold tracking-[-0.01em]">{v}</dd></div>)}
              </dl>
            </div>
            <Accordion variant="box" items={faq(w)} />
          </div>
          <div className="space-y-4">
            {c.profile?.repoUrl && <a href={c.profile.repoUrl} target="_blank" rel="noreferrer noopener" className="flex items-center justify-between rounded-[10px] bg-surface-card p-4 text-body-sm ring-1 ring-inset ring-border hover:bg-surface-raised">Source repository{c.profile.license ? ` · ${c.profile.license}` : ''}<ArrowUpRight className="size-4 text-fg-muted" aria-hidden /></a>}
            {c.website && <a href={c.website} target="_blank" rel="noreferrer noopener" className="flex items-center justify-between rounded-[10px] bg-surface-card p-4 text-body-sm ring-1 ring-inset ring-border hover:bg-surface-raised">{w.entity === 'Project' ? 'Project website' : 'Company website'}<ArrowUpRight className="size-4 text-fg-muted" aria-hidden /></a>}
            {w.entity === 'Project' && c.payoutAddress && <div className="rounded-[10px] bg-surface-card p-4 text-body-sm ring-1 ring-inset ring-border"><p className="text-label text-fg-muted">Funds go straight to</p><p className="num mt-1 break-all">{c.payoutAddress}</p></div>}
          </div>
        </div>
      </section>

      {c.profile && <ProfileSections p={c.profile} />}

      <section id="offerings" className={cn(SECTION, 'border-t border-border')}>
        <h2 className={h2}>{w.offerings}</h2>
        {c.offerings.length === 0 ? <p className="mt-3 text-body-sm text-fg-tertiary">No public offerings yet.</p> : (
          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-[14px]">
              <thead><tr className="text-left text-fg-muted">{['Offering', 'Status', w.priceLabel, w.offered, 'Closes', 'Available', ''].map((h, i) => <th key={i} scope="col" className={cn('h-[45px] py-3 pl-2 pr-4 font-normal', i >= 2 && i <= 5 && 'text-right')}>{h || <span className="sr-only">Open</span>}</th>)}</tr></thead>
              <tbody>{c.offerings.map((o) => (
                <tr key={o.id} className="border-t border-border hover:bg-surface-card">
                  <td className="py-3.5 pl-2 pr-4 font-medium"><Link href={`/offerings/${o.id}`} className="hover:underline">{o.name}</Link><div className="num text-label text-fg-muted">{o.ticker}</div></td>
                  <td className="py-3.5 pl-2 pr-4"><StatusPill tone={o.status === 'OPEN' ? 'success' : 'neutral'}>{o.status.toLowerCase()}</StatusPill></td>
                  <td className="num py-3.5 pl-2 pr-4 text-right font-medium">{dusd(o.pricePerShare)}</td>
                  <td className="num py-3.5 pl-2 pr-4 text-right font-medium">{w.showEquityPct ? pct(o.equityBps) : shares(o.totalShares)}</td>
                  <td className="num py-3.5 pl-2 pr-4 text-right font-medium">{date(o.endDate)}</td>
                  <td className="num py-3.5 pl-2 pr-4 text-right font-medium">{shares(o.availableShares)}</td>
                  <td className="py-3.5 pl-2 pr-2 text-right"><Link href={`/offerings/${o.id}`} className="text-brand hover:underline">View</Link></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      <section id="risks" className={cn(SECTION, 'border-t border-border')}>
        <h2 className={h2}>Risks</h2>
        <div className="mt-3 flex max-w-3xl flex-col gap-3 text-[14px] text-fg-tertiary">
          <p>This is a demonstration on Stellar Testnet. {w.demoNote}</p>
          <p>Prices on Equora come only from settled test trades, and a match is not a trade until the ledger confirms it.</p>
          <p>The platform has not been independently audited. Do not treat anything here as investment advice.</p>
        </div>
      </section>

      <section id="controls" className={cn(SECTION, 'border-t border-border')}>
        <h2 className={h2}>Controls</h2>
        <div className="mt-4 divide-y divide-border overflow-hidden rounded-[10px] ring-1 ring-inset ring-border">
          {[['Allowlist', `Only approved wallets can hold the ${w.tokenKind.toLowerCase()}; the contract refuses other transfers.`], ['Minter-only issuance', `${w.units.charAt(0).toUpperCase()}${w.units.slice(1)} are minted only by the offering contract during a subscription.`], ['Two-party settlement', 'Buyer and seller each sign their own part; both transfers happen or neither does.'], ['Pause switch', 'The token contract can be paused by its administrator.']].map(([k, v]) => <div key={k} className="grid gap-1 p-5 md:grid-cols-[14rem_1fr]"><p className="text-[16px] font-medium">{k}</p><p className="text-body-sm text-fg-tertiary">{v}</p></div>)}
        </div>
      </section>

      <section id="contracts" className={cn(SECTION, 'border-t border-border')}>
        <h2 className={h2}>Smart contracts</h2>
        {c.offerings.every((o) => !o.tokenContractId && !o.offeringContractId) ? <p className="mt-3 text-body-sm text-fg-tertiary">Contracts are deployed when an offering is opened.</p> : (
          <ul className="mt-4 space-y-3">
            {c.offerings.flatMap((o) => [[w.tokenKind, o.tokenContractId, o.ticker], ['Offering', o.offeringContractId, o.ticker]] as const).filter(([, id]) => id).map(([k, id, t]) => (
              <li key={`${t}-${k}`} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-surface-card p-4 ring-1 ring-inset ring-border">
                <span className="text-body-sm font-medium">{k} <span className="num text-fg-muted">· {t}</span></span>
                <a href={expertContract(id as string)} target="_blank" rel="noreferrer noopener" className="num flex items-center gap-1 text-label text-brand hover:underline">{(id as string).slice(0, 8)}…{(id as string).slice(-8)}<ArrowUpRight className="size-3.5" aria-hidden /></a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function CompanyProfile() {
  const { slug } = useParams<{ slug: string }>();
  const { data: c, isLoading, error, refetch } = useGetCompanyQuery(slug);
  return (
    <div className="mx-auto max-w-[84rem] px-[clamp(20px,3vw,40px)]">
      {isLoading ? <div className="py-10"><LoadingState label="Loading company" /></div> : error || !c ? <div className="py-10"><ErrorState title="Company not found" onRetry={refetch} /></div> : <Detail c={c} />}
    </div>
  );
}
