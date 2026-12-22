'use client';
import { ExternalLink } from 'lucide-react';
import { StatusBadge } from '@/components/ui/badge';
import { isTerminal, stellarExpert } from './format';
import { useGetTxQuery } from './market-api';

const COPY: Record<string, string> = {
  AWAITING_SIGNATURE: 'Waiting for you to approve in your wallet.',
  SUBMITTED: 'Submitted to Stellar Testnet. Waiting for ledger confirmation — this is not final yet.',
  CONFIRMED: 'Confirmed on-chain. The shares are in your wallet.',
  FAILED: 'The transaction failed. No assets moved.',
  EXPIRED: 'The transaction expired. No assets moved. You can try again.',
};

/** Polls the server, which verifies against the ledger. "Confirmed" only ever means the ledger said SUCCESS. */
export function TxTracker({ id }: { id: string }) {
  const { data } = useGetTxQuery(id, { pollingInterval: 3000, skipPollingIfUnfocused: true });
  const status = data?.status ?? 'SUBMITTED';
  return (
    <div role="status" aria-live="polite" className="space-y-2 rounded-md border border-border bg-surface-deep p-4">
      <div className="flex items-center justify-between gap-3"><span className="text-body-sm font-medium">Transaction</span><StatusBadge status={status} /></div>
      <p className="text-body-sm text-fg-tertiary">{data?.errorMessage ?? COPY[status]}</p>
      {data?.transactionHash && (
        <a className="num inline-flex items-center gap-1 text-label text-brand hover:underline" href={stellarExpert(data.transactionHash)} target="_blank" rel="noreferrer">
          {data.transactionHash.slice(0, 10)}…{data.transactionHash.slice(-6)} <ExternalLink className="size-3" aria-hidden /><span className="sr-only">view on Stellar Expert</span>
        </a>
      )}
      {!isTerminal(status) && <p className="text-label text-fg-muted">Checking the ledger every few seconds…</p>}
    </div>
  );
}
