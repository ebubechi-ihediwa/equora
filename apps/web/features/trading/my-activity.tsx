'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { DETAIL_CARD, DETAIL_TITLE } from '@/components/shared/detail';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { normalizeWalletError, signAuthEntryPreimage, signPasskeyEntry } from '@/features/wallet/services/wallet-kit';
import { dusd, shares, stellarExpert } from '@/features/market/format';
import { useCancelOrderMutation, useMyOrdersQuery, useMyTradesQuery, usePrepareSettlementMutation, useSignSettlementMutation, type TradeDto } from './trading-api';

export function MyOrders({ offeringId }: { offeringId: string }) {
  const { data } = useMyOrdersQuery(undefined, { pollingInterval: 6000, skipPollingIfUnfocused: true });
  const [cancel, { isLoading }] = useCancelOrderMutation();
  const rows = (data ?? []).filter((o) => o.offeringId === offeringId).slice(0, 15);
  return (
    <Card data-tour="order-orders" className={DETAIL_CARD}><CardTitle className={DETAIL_TITLE}>Your orders</CardTitle>
      {!rows.length ? <p className="text-body-sm text-fg-tertiary">No orders in this market.</p> : (
        <ul className="divide-y divide-border">{rows.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-body-sm">
            <span className="num"><strong className={o.side === 'BUY' ? 'text-success' : 'text-danger-fg'}>{o.side}</strong> {shares(o.remainingQuantity)}/{shares(o.quantity)} @ {dusd(o.limitPrice)}</span>
            <span className="flex items-center gap-2"><StatusBadge status={o.status} />
              {['OPEN', 'PARTIALLY_FILLED'].includes(o.status) && <Button size="sm" variant="secondary" loading={isLoading} onClick={() => cancel(o.id).unwrap().then(() => toast.success('Order cancelled')).catch((e: { message?: string }) => toast.error(e.message ?? 'Could not cancel'))}>Cancel</Button>}</span>
          </li>
        ))}</ul>
      )}
    </Card>
  );
}

function TradeRow({ t }: { t: TradeDto }) {
  const w = useWallet();
  const [prepare] = usePrepareSettlementMutation(); const [signSettlement] = useSignSettlementMutation();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  async function settle() {
    if (!w.address) { w.open(); return; }
    setBusy(true); setErr(null);
    try {
      const v = await prepare(t.id).unwrap();
      if (!v.signingRequest) { toast.info('Waiting for the counterparty to sign.'); return; }
      if (v.signingRequest.address !== w.address) throw new Error(`Switch your wallet to ${v.signingRequest.address.slice(0, 6)}… to sign this trade.`);
      const req = v.signingRequest;
      const signature = req.kind === 'passkey' ? await signPasskeyEntry(req.entryXdr, req.validUntil) : await signAuthEntryPreimage(req.preimageXdr, w.address);
      const done = await signSettlement({ id: t.id, signature }).unwrap();
      toast.info(done.signed.buyer && done.signed.seller ? 'Both parties signed — settlement submitted.' : 'Signed. Waiting for the counterparty.');
    } catch (e) {
      const a = e as { code?: string; message?: string };
      setErr(a?.code ? (a.message ?? 'Failed.') : (a?.message?.startsWith('Switch') ? a.message : normalizeWalletError(e).message));
    } finally { setBusy(false); }
  }

  const label = t.status === 'MATCHED' ? 'Matched — awaiting settlement' : null;
  return (
    <li className="space-y-1 py-2 text-body-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="num"><strong>{t.role}</strong> {shares(t.quantity)} {t.offering.ticker} @ {dusd(t.executionPrice)}</span>
        <StatusBadge status={t.status} />
      </div>
      {label && <p className="text-label text-fg-muted">Both parties must sign settlement in their wallets. Nothing has moved yet.</p>}
      {t.status === 'SETTLEMENT_PENDING' && <p className="text-label text-fg-muted">Collecting signatures / confirming on Stellar Testnet. Not final until confirmed.</p>}
      {t.status === 'FAILED' && <p className="text-label text-danger-fg">{t.failureReason ?? 'Settlement did not complete.'} No assets moved.</p>}
      {t.settlementTransaction?.transactionHash && <a className="num text-label text-brand hover:underline" href={stellarExpert(t.settlementTransaction.transactionHash)} target="_blank" rel="noreferrer">View on Stellar Expert</a>}
      {['MATCHED', 'SETTLEMENT_PENDING'].includes(t.status) && <div><Button size="sm" data-tour="trade-sign" data-trade={t.id} loading={busy} onClick={settle}>{t.status === 'MATCHED' ? 'Start settlement & sign' : 'Sign settlement'}</Button></div>}
      {err && <p role="alert" className="text-label text-danger-fg">{err}</p>}
    </li>
  );
}

export function MyTrades({ offeringId }: { offeringId: string }) {
  const { data } = useMyTradesQuery(undefined, { pollingInterval: 5000, skipPollingIfUnfocused: true });
  const rows = (data ?? []).filter((t) => t.offeringId === offeringId).slice(0, 15);
  return (
    <Card data-tour="order-executions" className={DETAIL_CARD}><CardTitle className={DETAIL_TITLE}>Your executions</CardTitle>
      <p className="text-label text-fg-muted">Settlement uses a dual-signature Soroban call: you sign only your own authorisation. Some wallets cannot sign authorisation entries yet (see notes).</p>
      {!rows.length ? <p className="text-body-sm text-fg-tertiary">No executions yet.</p> : <ul className="divide-y divide-border">{rows.map((t) => <TradeRow key={t.id} t={t} />)}</ul>}
    </Card>
  );
}
