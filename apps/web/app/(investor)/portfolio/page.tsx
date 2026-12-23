'use client';
import { assetWordsFor } from '@equora/shared';
import { PieChart } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Stat } from '@/components/shared/stat';
import { dusd, shares } from '@/features/market/format';
import { ScopeNote } from '@/features/overview/scope-note';
import { usePortfolioScope } from '@/features/overview/use-portfolio-scope';

export default function PortfolioPage() {
  const scope = usePortfolioScope();
  const { data, isLoading, error, refetch } = scope;
  const w = assetWordsFor(data?.holdings.map((h) => h.company.assetClass) ?? []);
  const total = data?.holdings.reduce((a, h) => a + BigInt(h.referenceValue), 0n) ?? 0n;
  const cash = data?.funds.reduce((a, f) => a + BigInt(f.dusd), 0n) ?? 0n;
  return (
    <>
      <PageHeader title="Portfolio" description="Balances are read from Stellar Testnet — the chain is the source of truth." />
      <ScopeNote s={scope} />
      {isLoading ? <LoadingState label="Reading balances from the chain" /> : error ? <ErrorState message="Could not read on-chain balances." onRetry={refetch} /> : !data?.holdings.length ? (
        <EmptyState icon={PieChart} title="Your portfolio is empty" description="Tokens you acquire appear here, reconciled against on-chain balances." action={<Button asChild><Link href="/discover">Explore offerings</Link></Button>} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2"><Stat label="Holdings value" value={dusd(total)} hint="At offering price (reference, not a market price)" /><Stat label="DUSD balance" value={dusd(cash)} /></div>
          <Table>
            <THead><Tr><Th>{w.entity}</Th><Th>Ticker</Th><Th numeric>{w.units.charAt(0).toUpperCase() + w.units.slice(1)}</Th><Th numeric>Reference price</Th><Th numeric>Reference value</Th></Tr></THead>
            <TBody>{data.holdings.map((h) => (
              <Tr key={h.tokenContractId + h.walletAddress}>
                <Td><Link className="text-brand hover:underline" href={`/offerings/${h.offeringId}`}>{h.company.name}</Link></Td>
                <Td className="num">{h.ticker}</Td><Td numeric>{shares(h.balance)}</Td><Td numeric>{dusd(h.referencePrice)}</Td><Td numeric>{dusd(h.referenceValue)}</Td>
              </Tr>
            ))}</TBody>
          </Table>
        </>
      )}
    </>
  );
}
