'use client';
import { ChevronRight, ExternalLink, Info } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DETAIL_TITLE, DetailCard, KeyValueRows } from '@/components/shared/detail';
import { LogoTile } from '@/components/shared/asset';
import { StatusPill } from '@/components/shared/listing';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { AssetChart } from '@/features/market/asset-chart';
import { useCatalogAssetQuery } from '@/features/market/catalog-api';
import { IssuerCard } from '@/features/market/issuer-card';
import { ReferenceCard } from '@/features/market/reference-card';

const whole = (v: string) => BigInt(v.split('.')[0] || '0').toLocaleString('en-US');

export default function CatalogAssetPage() {
  const { asset } = useParams<{ asset: string }>();
  const [code = '', issuer = ''] = decodeURIComponent(asset).split('-');
  const { data, isLoading, error, refetch } = useCatalogAssetQuery({ code, issuer });
  if (isLoading) return <LoadingState label="Loading asset" />;
  if (error || !data) return <ErrorState title="Asset not found" message="This asset could not be loaded from Stellar Testnet." onRetry={refetch} />;
  const a = data.asset;
  const last = data.candles.at(-1);
  const traded = data.candles.reduce((n, c) => n + c.trades, 0);

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-label text-fg-muted">
        <Link href="/discover" className="hover:text-fg">Discover</Link><ChevronRight className="size-3.5" aria-hidden /><span className="text-fg">{a.code}</span>
      </nav>
      <div className="flex items-center gap-4">
        <LogoTile name={a.code} src={data.reference?.image} round />
        <div className="min-w-0">
          <h1 className={DETAIL_TITLE}>{a.code}</h1>
          <p className="num truncate text-body-sm text-fg-muted">{a.homeDomain ?? 'No home domain'} · issuer {a.issuer.slice(0, 6)}…{a.issuer.slice(-6)}</p>
        </div>
        <div className="ml-auto hidden gap-2 sm:flex">{a.authRequired && <StatusPill tone="warning">Permissioned</StatusPill>}{a.clawback && <StatusPill>Clawback</StatusPill>}</div>
      </div>
      <p className="flex items-start gap-2 rounded-card bg-surface-card p-3 text-label text-fg-tertiary ring-1 ring-inset ring-border"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />External Stellar Testnet asset shown for reference. It is not an Equora offering and cannot be traded here. Anyone can issue any asset code on Testnet, so check the issuer.</p>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <DetailCard title="Price history">
          <div>
            <p className="num text-[32px] font-medium leading-none tracking-[-0.03em]">{last ? `${Number(last.close).toPrecision(5)} ${data.quote}` : '—'}</p>
            <p className="mt-1 text-label text-fg-muted">{last ? `Last daily close, ${new Date(last.t).toLocaleDateString()}` : `No trades against ${data.quote} in the last 180 days`}</p>
          </div>
          <AssetChart candles={data.candles} quote={data.quote} />
          <p className="text-micro text-fg-muted">Daily closing price of {a.code} in {data.quote} from Stellar DEX trades. {traded} trade{traded === 1 ? '' : 's'} in the last 180 days.</p>
        </DetailCard>

        <DetailCard title="Asset details">
          <KeyValueRows rows={[
            ['Holders', a.holders.toLocaleString('en-US')],
            ['Supply', `${whole(a.supply)} ${a.code}`],
            ['Home domain', a.homeDomain ?? '—'],
            ['Authorization required', a.authRequired ? 'Yes' : 'No'],
            ['Can revoke access', a.authRevocable ? 'Yes' : 'No'],
            ['Clawback enabled', a.clawback ? 'Yes' : 'No'],
            ['Network', 'Stellar Testnet'],
          ]} />
          <a href={a.explorerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-body-sm font-medium text-brand hover:underline">View on Stellar Expert <ExternalLink className="size-3.5" aria-hidden /></a>
        </DetailCard>
      </div>

      {data.issuer && <IssuerCard t={data.issuer} code={a.code} company={data.company} />}
      {data.reference && <ReferenceCard r={data.reference} code={a.code} />}

      <DetailCard title="Recent trades">
        {data.recent.length === 0 ? <p className="text-body-sm text-fg-tertiary">No trades against {data.quote} yet on the Stellar DEX.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-body-sm">
            <thead><tr className="text-left text-label text-fg-muted"><th className="py-2 pr-4 font-normal">Time</th><th className="py-2 pr-4 text-right font-normal">Price ({data.quote})</th><th className="py-2 pr-4 text-right font-normal">Amount ({a.code})</th><th className="py-2 text-right font-normal">Total ({data.quote})</th></tr></thead>
            <tbody className="divide-y divide-border">{data.recent.map((t, i) => (
              <tr key={i}><td className="num py-2 pr-4">{new Date(t.time).toLocaleString()}</td><td className="num py-2 pr-4 text-right">{t.price}</td><td className="num py-2 pr-4 text-right">{t.amount}</td><td className="num py-2 text-right">{t.counterAmount}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </DetailCard>
      <p className="text-micro text-fg-muted">Source: Stellar Horizon (Testnet) · updated {new Date(data.fetchedAt).toLocaleTimeString()}</p>
    </div>
  );
}
