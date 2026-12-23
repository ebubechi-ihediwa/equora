'use client';
import { ExternalLink } from 'lucide-react';
import { DetailCard } from '@/components/shared/detail';
import type { CompanyInfo, IssuerToml } from './catalog-api';

/** What the issuer says about itself in its own stellar.toml. Self-declared: Equora has not checked any of it. */
export function IssuerCard({ t, code, company }: { t: IssuerToml; code: string; company?: CompanyInfo | null }) {
  const org = t.org, cur = t.currency;
  const name = org?.name ?? t.domain;
  if (!org && !cur) return null;
  return (
    <DetailCard title="About the issuer">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {(cur?.image ?? org?.logo) ? <img src={(cur?.image ?? org?.logo) as string} alt="" referrerPolicy="no-referrer" className="size-10 rounded-pill bg-white object-contain" /> : null}
        <div className="min-w-0"><p className="truncate text-body font-medium">{name}</p><p className="truncate text-label text-fg-muted">{t.domain}</p></div>
      </div>
      {cur?.description ?? org?.description ? <p className="line-clamp-5 text-body-sm text-fg-tertiary">{cur?.description ?? org?.description}</p> : null}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm">
        {org?.url && <a href={org.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-brand hover:underline">Website <ExternalLink className="size-3" aria-hidden /></a>}
        {org?.github && <span className="text-fg-secondary">GitHub: {org.github}</span>}
        {org?.twitter && <span className="text-fg-secondary">X: {org.twitter}</span>}
      </div>
      {!t.listsAsset && <p className="text-label text-warning-fg">This issuer&apos;s stellar.toml does not list {code} under this issuer account, so the details above may not describe this asset.</p>}
      {company && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-label text-fg-muted">Company facts</p>
          <p className="text-body-sm font-medium">{company.name}{company.description ? <span className="font-normal text-fg-tertiary"> · {company.description}</span> : null}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-body-sm">
            {([['Founded', company.foundedYear], ['Headquarters', company.headquarters], ['Country', company.country], ['Industry', company.industries.join(', ') || null], ['Employees', company.employees]] as const).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-fg-muted">{k}</dt><dd className="text-fg-secondary">{v}</dd></div>
            ))}
          </dl>
          <p className="text-micro text-fg-muted">Third-party data from <a href={company.url} target="_blank" rel="noreferrer noopener" className="text-brand hover:underline">Wikidata</a>{company.wikipedia ? <> · <a href={company.wikipedia} target="_blank" rel="noreferrer noopener" className="text-brand hover:underline">Wikipedia</a></> : null}, matched by the website this issuer proved it controls. Not verified by Equora.</p>
        </div>
      )}
      <p className="text-micro text-fg-muted">Self-declared by the issuer in <a href={t.url} target="_blank" rel="noreferrer noopener" className="text-brand hover:underline">stellar.toml</a> and not verified by Equora · fetched {new Date(t.fetchedAt).toLocaleTimeString()}</p>
    </DetailCard>
  );
}
