'use client';
import { CandlestickChart } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { dusd, shares } from '@/features/market/format';
import { useMarketsQuery } from './trading-api';

export function MarketList() {
  const { data, isLoading, error, refetch } = useMarketsQuery(undefined, { pollingInterval: 15000, skipPollingIfUnfocused: true });
  if (isLoading) return <LoadingState label="Loading markets" />;
  if (error) return <ErrorState onRetry={refetch} />;
  if (!data?.length) return <EmptyState icon={CandlestickChart} title="No markets yet" description="A market opens for each equity token once its offering is live." />;
  return (
    <Table>
      <THead><Tr><Th>Market</Th><Th numeric>Indicative price</Th><Th numeric>Best bid</Th><Th numeric>Best ask</Th><Th numeric>24h volume</Th><Th><span className="sr-only">Trade</span></Th></Tr></THead>
      <TBody>{data.map((m) => (
        <Tr key={m.offeringId}>
          <Td><div className="font-medium">{m.company.name}</div><div className="num text-label text-fg-muted">{m.ticker}</div></Td>
          <Td numeric>{dusd(m.lastTradePrice ?? m.offeringPrice)}<div className="mt-0.5">{m.indicativePriceSource === 'LAST_SETTLED_TRADE' ? <Badge tone="success">Last settled trade</Badge> : <Badge>Offering price · no trades yet</Badge>}</div></Td>
          <Td numeric>{m.bestBid ? dusd(m.bestBid) : '—'}</Td><Td numeric>{m.bestAsk ? dusd(m.bestAsk) : '—'}</Td>
          <Td numeric>{m.trades24h ? `${shares(m.volume24hShares)} sh · ${dusd(m.volume24hValue, 0)}` : 'No settled trades'}</Td>
          <Td><Button asChild size="sm"><Link href={`/markets/${m.offeringId}`}>Trade</Link></Button></Td>
        </Tr>
      ))}</TBody>
    </Table>
  );
}
