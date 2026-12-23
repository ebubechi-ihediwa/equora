'use client';
import { assetWordsFor } from '@equora/shared';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/badge';
import { Avatar } from '@/components/shared/listing';
import { dusd, shares, stellarExpert } from '@/features/market/format';
import { useListTxsQuery, type PortfolioDto } from '@/features/market/market-api';

const LABEL: Record<string, string> = { SUBSCRIPTION: 'Subscription', ELIGIBILITY_SYNC: 'Eligibility sync', DEMO_FAUCET: 'Demo faucet', TRADE_SETTLEMENT: 'Trade settlement', OFFERING_REGISTRATION: 'Offering registration' };
const card = 'rounded-card bg-surface-card p-6 ring-1 ring-inset ring-border';
const head = 'text-[20px] font-semibold tracking-[-0.01em]';

function RowsSkeleton() {
  return (
    <ul className="mt-4 divide-y divide-border" aria-busy aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex items-center gap-3 py-3"><Skeleton className="size-9 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/4" /></div><Skeleton className="h-4 w-16" /></li>
      ))}
    </ul>
  );
}

export function Holdings({ data, loading }: { data: PortfolioDto | undefined; loading?: boolean }) {
  const rows = data?.holdings ?? [];
  return (
    <section aria-label="Your holdings" className={card}>
      <div className="flex items-center justify-between"><h2 className={head}>Your holdings</h2><Link href="/portfolio" className="text-label text-brand hover:underline">Portfolio</Link></div>
      {loading ? <RowsSkeleton /> : rows.length === 0 ? (
        <div className="mt-4 rounded-card border border-dashed border-border p-6 text-center"><p className="text-body font-medium">No holdings yet</p><p className="mt-1 text-body-sm text-fg-tertiary">Subscribe to an open offering and your tokens appear here.</p><Link href="/discover" className="mt-3 inline-block text-body-sm font-medium text-brand hover:underline">Explore offerings</Link></div>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {rows.map((h) => (
            <li key={`${h.walletAddress}-${h.offeringId}`}>
              <Link href={`/markets/${h.offeringId}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-surface-raised/50">
                <Avatar name={h.company.name} />
                <div className="min-w-0 flex-1"><p className="truncate text-body font-medium">{h.company.name}</p><p className="num text-label text-fg-muted">{h.ticker}</p></div>
                <div className="text-right"><p className="num text-body font-medium">{dusd(h.referenceValue)}</p><p className="num text-label text-fg-muted">{shares(h.balance)} {assetWordsFor([h.company.assetClass]).units}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RecentActivity() {
  const { data, isLoading } = useListTxsQuery(undefined, { pollingInterval: 10000, skipPollingIfUnfocused: true });
  const rows = data?.items.slice(0, 5) ?? [];
  return (
    <section aria-label="Recent activity" className={card}>
      <div className="flex items-center justify-between"><h2 className={head}>Recent activity</h2><Link href="/activity" className="text-label text-brand hover:underline">View all</Link></div>
      {isLoading ? <RowsSkeleton /> : rows.length === 0 ? <p className="mt-4 text-body-sm text-fg-tertiary">Nothing yet. Subscriptions and demo funding appear here.</p> : (
        <ul className="mt-4 divide-y divide-border">
          {rows.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="text-body font-medium">{LABEL[t.transactionType] ?? t.transactionType}</p><p className="num text-label text-fg-muted">{new Date(t.createdAt).toLocaleString()}</p></div>
              <div className="flex shrink-0 items-center gap-3"><StatusBadge status={t.status} />{t.transactionHash && <a className="num text-label text-brand hover:underline" target="_blank" rel="noreferrer" href={stellarExpert(t.transactionHash)}>{t.transactionHash.slice(0, 6)}…</a>}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
