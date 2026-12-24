'use client';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { useAdminSystemQuery } from './admin-api';

function Row({ ok, label, detail }: { ok: boolean | null; label: string; detail?: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-b border-border py-3 last:border-0">
      {ok === null ? <span className="mt-0.5 size-4 rounded-full border border-border" aria-hidden /> : ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />}
      <div className="min-w-0"><p className="text-body-sm font-medium">{label}</p>{detail && <p className="num break-all text-label text-fg-muted">{detail}</p>}</div>
    </li>
  );
}

export function SystemStatusPanel() {
  const { data, isLoading, error, refetch } = useAdminSystemQuery(undefined, { pollingInterval: 20000, skipPollingIfUnfocused: true });
  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={refetch} />;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardTitle>Stellar network</CardTitle><ul>
        <Row ok={data.rpc.ok} label={data.rpc.ok ? `RPC healthy · ledger ${data.rpc.latestLedger?.toLocaleString('en-US')}` : `RPC unavailable${data.rpc.error ? `: ${data.rpc.error}` : ''}`} detail={`${data.network} · ${data.rpcUrl}`} />
        <Row ok={data.signer.exists} label={data.signer.address ? (data.signer.exists ? 'Platform signer funded and active' : 'Platform signer account not found on the network') : 'Platform signer not configured'} detail={data.signer.address ?? 'Set PLATFORM_SIGNER_SECRET'} />
        <Row ok={!!data.contracts.paymentAsset} label="Payment asset (DUSD)" detail={data.contracts.paymentAsset ?? 'Not configured'} />
        <Row ok={!!data.contracts.exchange} label="Exchange contract" detail={data.contracts.exchange ?? 'Not configured: trading is unavailable'} />
      </ul></Card>
      <Card><CardTitle>Platform features</CardTitle><ul>
        <Row ok={data.autoDeploy} label={data.autoDeploy ? 'Automatic offering deployment on' : 'Automatic offering deployment off'} detail={data.autoDeploy ? 'Approving an offering deploys and opens its contracts.' : 'Needs PLATFORM_SIGNER_SECRET and PAYMENT_ASSET_ID, and AUTO_DEPLOY_OFFERINGS not set to false.'} />
        <Row ok={data.indexer.enabled ? !data.indexer.lastError : null} label={data.indexer.enabled ? `Holdings indexer reading ${data.indexer.tokens} token${data.indexer.tokens === 1 ? '' : 's'}` : 'Holdings indexer off'} detail={data.indexer.enabled ? `${data.indexer.eventsSeen} events seen · ${data.indexer.holdingsUpdated} holdings refreshed${data.indexer.lastRunAt ? ` · last run ${new Date(data.indexer.lastRunAt).toLocaleTimeString()}` : ''}${data.indexer.lastError ? ` · ${data.indexer.lastError}` : ''}` : 'Holdings only refresh when a user opens the app.'} />
        <Row ok={data.oracle.contractId ? true : null} label={data.oracle.contractId ? 'Price oracle connected' : 'No price oracle configured'} detail={data.oracle.contractId ?? 'Set ORACLE_CONTRACT_ID to anchor order prices to a live feed.'} />
        <Row ok={data.oracle.bandsEnabled} label={data.oracle.bandsEnabled ? 'Order price bands on' : 'Order price bands off'} detail="Orders far from the reference price are refused (fat-finger protection)." />
        <Row ok={data.pushEnabled} label={data.pushEnabled ? 'Web push notifications on' : 'Web push notifications off (in-app still works)'} detail={data.pushEnabled ? undefined : 'Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.'} />
      </ul></Card>
    </div>
  );
}
