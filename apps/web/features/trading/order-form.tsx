'use client';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { parseUnits, PAYMENT_DECIMALS, totalCost } from '@equora/shared';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input, UnitInput } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DemoNotice } from '@/components/shared/demo-notice';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { dusd, shares } from '@/features/market/format';
import { useAvailabilityQuery, useCreateOrderMutation } from './trading-api';

const PRICE = /^\d{1,9}(\.\d{1,7})?$/;
const QTY = /^[1-9]\d{0,9}$/;

/** Limit orders only. Review before submit; quantity committed to a match cannot be cancelled. */
export function OrderForm({ offeringId, ticker, refPrice }: { offeringId: string; ticker: string; refPrice: string }) {
  const w = useWallet();
  const { data: av } = useAvailabilityQuery({ id: offeringId, wallet: w.address ?? '' }, { skip: !w.address || !w.isVerified, pollingInterval: 20000 });
  const [create, { isLoading }] = useCreateOrderMutation();
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [qty, setQty] = useState(''); const [price, setPrice] = useState('');
  const [review, setReview] = useState(false); const [error, setError] = useState<string | null>(null);
  const key = useRef<string>(crypto.randomUUID());

  const okQty = QTY.test(qty), okPrice = PRICE.test(price) && parseUnits(price, PAYMENT_DECIMALS) > 0n;
  const total = useMemo(() => (okQty && okPrice ? totalCost(BigInt(qty), parseUnits(price, PAYMENT_DECIMALS)) : null), [okQty, okPrice, qty, price]);
  const over = total !== null && av ? (side === 'BUY' ? total > BigInt(av.dusdAvailable) : BigInt(qty) > BigInt(av.sharesAvailable)) : false;
  const ready = w.status === 'connected' && w.isVerified && w.canTransact;

  async function submit() {
    if (!w.address || total === null) return;
    setError(null);
    try {
      const r = await create({ offeringId, walletAddress: w.address, side, quantity: qty, limitPrice: price, idempotencyKey: key.current }).unwrap();
      key.current = crypto.randomUUID(); setReview(false); setQty('');
      toast.success(r.trades.length ? `${r.trades.length} match${r.trades.length > 1 ? 'es' : ''} found — awaiting settlement` : 'Order placed');
    } catch (e) { setError((e as { message?: string }).message ?? 'Order failed.'); setReview(false); }
  }

  return (
    <Card>
      <CardTitle>Place a limit order</CardTitle>
      <Tabs value={side} onValueChange={(v) => { setSide(v as 'BUY' | 'SELL'); setReview(false); }}>
        <TabsList><TabsTrigger value="BUY">Buy</TabsTrigger><TabsTrigger value="SELL">Sell</TabsTrigger></TabsList>
      </Tabs>
      {!ready ? <div className="space-y-3"><p className="text-body-sm text-fg-tertiary">Connect and verify your Testnet wallet to trade.</p><Button onClick={w.open}>Connect wallet</Button></div> : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (okQty && okPrice && !over) setReview(true); }}>
          <p className="num text-label text-fg-muted">
            {av ? (side === 'BUY' ? `Available: ${dusd(av.dusdAvailable)}` : `Available: ${shares(av.sharesAvailable)} ${ticker}`) : 'Reading on-chain balance…'}
          </p>
          <Field id="o-price" label="Limit price" hint={`Offering price ${dusd(refPrice)}`}><UnitInput id="o-price" unit="DUSD" inputMode="decimal" value={price} onChange={(e) => { setPrice(e.target.value.trim()); setReview(false); }} invalid={!!price && !okPrice} /></Field>
          <Field id="o-qty" label="Quantity" error={qty && !okQty ? 'Enter a whole number of shares.' : over ? (side === 'BUY' ? 'Exceeds your available DUSD.' : 'Exceeds your available shares.') : undefined}>
            <Input id="o-qty" inputMode="numeric" value={qty} onChange={(e) => { setQty(e.target.value.trim()); setReview(false); }} invalid={(!!qty && !okQty) || over} />
          </Field>
          <div className="flex justify-between rounded-md bg-surface-deep p-3 text-body-sm font-medium"><span>Estimated total</span><span className="num">{total !== null ? dusd(total) : '—'}</span></div>
          {!review ? <Button type="submit" className="w-full" disabled={!okQty || !okPrice || over}>Review order</Button> : (
            <div className="space-y-3 rounded-md border border-border p-3">
              <p className="text-body-sm"><strong>{side === 'BUY' ? 'Buy' : 'Sell'} {shares(qty)} {ticker}</strong> at up to / at least <span className="num">{dusd(parseUnits(price, PAYMENT_DECIMALS))}</span> each. If it crosses the book it matches immediately, but <strong>a match is not a completed trade</strong> — both parties then sign settlement in their wallets.</p>
              <div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => setReview(false)}>Edit</Button><Button type="button" className="flex-1" loading={isLoading} onClick={submit}>Confirm {side === 'BUY' ? 'buy' : 'sell'} order</Button></div>
            </div>
          )}
          {error && <p role="alert" className="text-body-sm text-danger-fg">{error}</p>}
        </form>
      )}
      <DemoNotice compact />
    </Card>
  );
}
