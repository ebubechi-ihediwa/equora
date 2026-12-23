'use client';
import { assetWordsFor } from '@equora/shared';
import { Droplets } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { dusd } from '@/features/market/format';
import { useFaucetMutation, type PortfolioDto } from '@/features/market/market-api';
import { ScopeNote } from './scope-note';
import type { usePortfolioScope } from './use-portfolio-scope';

export function sums(data: PortfolioDto | undefined) {
  const cash = data?.funds.reduce((a, f) => a + BigInt(f.dusd), 0n) ?? 0n;
  const value = data?.holdings.reduce((a, h) => a + BigInt(h.referenceValue), 0n) ?? 0n;
  return { cash, value, total: cash + value, held: data?.holdings.length ?? 0 };
}

/** Balance first: the number people open the page for, with its breakdown and the two actions that change it. */
export function BalanceHero({ data, loading, scope }: { data: PortfolioDto | undefined; loading: boolean; scope: ReturnType<typeof usePortfolioScope> }) {
  const w = useWallet();
  const [faucet, { isLoading }] = useFaucetMutation();
  const { cash, value, total, held } = sums(data);
  const words = assetWordsFor(data?.holdings.map((h) => h.company.assetClass) ?? []);
  const cells: [string, string, string][] = [
    ['Cash', dusd(cash), scope.address ? 'DUSD in this wallet' : 'DUSD in your wallets'],
    [words.units.charAt(0).toUpperCase() + words.units.slice(1), held ? dusd(value) : '—', 'At offering price'],
    [`${words.entities} held`, String(held), held === 1 ? words.entity.toLowerCase() : words.entities.toLowerCase()],
  ];
  return (
    <section data-tour="balance" aria-label="Balance" className="rounded-card bg-surface-card p-6 ring-1 ring-inset ring-border">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-body-sm text-fg-muted">Total balance</p>
          <div className="num mt-1 text-[clamp(2.25rem,4.5vw,3.25rem)] font-medium leading-none tracking-[-0.03em]" aria-live="polite">{loading ? <Skeleton className="h-[clamp(2.25rem,4.5vw,3.25rem)] w-56" /> : dusd(total)}</div>
          <ScopeNote s={scope} />
          <p className="mt-2 text-label text-fg-tertiary">Read from the Stellar ledger. Holdings are valued at their offering price, not a market price.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button loading={isLoading} disabled={!w.isVerified} title={w.isVerified ? undefined : 'Connect and verify a wallet first'}
            onClick={() => faucet().unwrap().then(() => toast.success('10,000 DUSD sent to your wallet')).catch((e: { message?: string }) => toast.error(e.message ?? 'Faucet failed'))}>
            <Droplets aria-hidden /> Get 10,000 DUSD
          </Button>
          <Button asChild variant="secondary"><Link href="/discover">Explore offerings</Link></Button>
        </div>
      </div>
      <dl className="mt-6 grid gap-px overflow-hidden rounded-card bg-border ring-1 ring-inset ring-border sm:grid-cols-3">
        {cells.map(([k, v, hint]) => (
          <div key={k} className="bg-surface-card p-4"><dt className="text-label text-fg-muted">{k}</dt><dd className="num mt-1 text-[20px] font-medium tracking-[-0.01em]">{loading ? <Skeleton className="h-6 w-24" /> : v}</dd><p className="text-micro text-fg-tertiary">{hint}</p></div>
        ))}
      </dl>
    </section>
  );
}
