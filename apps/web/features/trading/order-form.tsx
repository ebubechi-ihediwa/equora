'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { toast } from 'sonner';
import { parseUnits, PAYMENT_DECIMALS, totalCost } from '@equora/shared';
import { Button } from '@/components/ui/button';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearOrderDraft } from '@/store/ui-slice';
import { useAccountFunding } from '@/features/wallet/hooks/use-account-funding';
import { FundAccountNotice } from '@/features/wallet/components/fund-account-notice';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { dusd, dusdExact, shares } from '@/features/market/format';
import { FOLLOWS_TRADE, guideClearSkip, guideShouldAutoStart, showGuideStep, type GuideStep } from './trade-guide';
import { useAvailabilityQuery, useCreateOrderMutation, useMyTradesQuery, useReferenceQuery } from './trading-api';

const PRICE = /^\d{1,9}(\.\d{1,7})?$/;
const QTY = /^[1-9]\d{0,9}$/;

/** Limit orders only. Review before submit; quantity committed to a match cannot be cancelled. */
export function OrderForm({ offeringId, ticker, refPrice, units = 'shares' }: { offeringId: string; ticker: string; refPrice: string; units?: string }) {
  const w = useWallet();
  const funding = useAccountFunding();
  const { data: av } = useAvailabilityQuery({ id: offeringId, wallet: w.address ?? '' }, { skip: !w.address || !w.isVerified, pollingInterval: 20000 });
  const [create, { isLoading }] = useCreateOrderMutation();
  const { data: ref } = useReferenceQuery(offeringId, { pollingInterval: 30000 });
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [qty, setQty] = useState(''); const [price, setPrice] = useState('');
  const [review, setReview] = useState(false); const [error, setError] = useState<string | null>(null);
  const key = useRef<string>(crypto.randomUUID());
  const [guide, setGuide] = useState<GuideStep | null>(null);
  const [guideTrade, setGuideTrade] = useState<string | null>(null);
  // After a match the guide follows that trade through signing and settlement.
  const { data: myTrades } = useMyTradesQuery(undefined, { skip: !guideTrade || !guide, pollingInterval: 3000 });
  const followed = myTrades?.find((t) => t.id === guideTrade);
  const wanted: GuideStep | null = !followed ? null : followed.status === 'SETTLED' ? 'done' : followed.status === 'FAILED' ? 'failed'
    : followed.status === 'MATCHED' ? 'sign' : followed.signed[followed.role === 'BUYER' ? 'buyer' : 'seller'] ? 'waiting' : 'sign';
  if (guide && FOLLOWS_TRADE.includes(guide) && wanted && wanted !== guide) setGuide(wanted); // adjust during render
  const dispatch = useAppDispatch();
  const draft = useAppSelector((st) => st.ui.orderDraft);
  // Clicking an order-book row prefills this form; the draft is consumed once applied.
  const [seen, setSeen] = useState(0);
  if (draft && draft.nonce !== seen) { // adjust state during render rather than in an effect
    setSeen(draft.nonce); setSide(draft.side); setPrice(draft.price); setQty(draft.qty); setReview(false); setError(null);
    if (guideShouldAutoStart()) setGuide('review');
  }
  useEffect(() => {
    if (!draft) return;
    dispatch(clearOrderDraft());
    document.getElementById('order-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [draft, dispatch]);

  // The guide highlights whatever the current step needs; the form moves it along as the person acts.
  useEffect(() => {
    if (!guide) return;
    let remove: (() => void) | undefined; let cancelled = false;
    const t = setTimeout(() => { void showGuideStep(guide, () => setGuide(null), guideTrade).then((r) => { if (cancelled) r(); else remove = r; }); }, 250);
    return () => { cancelled = true; clearTimeout(t); remove?.(); };
  }, [guide, guideTrade]);

  const okQty = QTY.test(qty), okPrice = PRICE.test(price) && parseUnits(price, PAYMENT_DECIMALS) > 0n;
  const total = useMemo(() => (okQty && okPrice ? totalCost(BigInt(qty), parseUnits(price, PAYMENT_DECIMALS)) : null), [okQty, okPrice, qty, price]);
  const outOfBand = !!ref && okPrice && (parseUnits(price, PAYMENT_DECIMALS) < BigInt(ref.low) || parseUnits(price, PAYMENT_DECIMALS) > BigInt(ref.high));
  const blocked = outOfBand && !!ref?.enforced;
  const over = total !== null && av ? (side === 'BUY' ? total > BigInt(av.dusdAvailable) : BigInt(qty) > BigInt(av.sharesAvailable)) : false;
  const ready = w.status === 'connected' && w.isVerified && w.canTransact;

  async function submit() {
    if (!w.address || total === null) return;
    setError(null);
    try {
      const r = await create({ offeringId, walletAddress: w.address, side, quantity: qty, limitPrice: price, idempotencyKey: key.current }).unwrap();
      key.current = crypto.randomUUID(); setReview(false); setQty('');
      setGuideTrade(r.trades[0]?.id ?? null);
      setGuide((g) => (g ? (r.trades.length ? 'sign' : 'resting') : g));
      toast.success(r.trades.length ? `${r.trades.length} match${r.trades.length > 1 ? 'es' : ''} found — awaiting settlement` : 'Order placed');
    } catch (e) { setError((e as { message?: string }).message ?? 'Order failed.'); setReview(false); setGuide((g) => (g === 'confirm' ? 'review' : g)); }
  }

  const box = 'flex items-center gap-3 bg-canvas p-4';
  const pill = 'flex h-[38px] shrink-0 items-center rounded-[32px] bg-surface-raised px-3 text-[16px] font-medium';
  const inputCls = 'num h-11 min-w-0 flex-1 bg-transparent text-[28px] font-medium tracking-[-0.02em] outline-none placeholder:text-fg-disabled disabled:opacity-50';
  const flip = () => { setSide(side === 'BUY' ? 'SELL' : 'BUY'); setReview(false); };

  return (
    <div id="order-form" className="rounded-card bg-surface-card p-6 ring-1 ring-inset ring-border">
      <div className="flex items-center justify-between gap-3"><div role="tablist" aria-label="Order side" className="flex h-8 w-[115px] items-center gap-0.5 rounded-[4px] bg-surface-deep p-0.5">
        {(['BUY', 'SELL'] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={side === v} onClick={() => { setSide(v); setReview(false); }} className={`h-7 flex-1 rounded-[4px] text-[14px] font-medium transition-colors ${side === v ? 'bg-fg text-canvas' : 'text-fg-muted hover:text-fg'}`}>{v === 'BUY' ? 'Buy' : 'Sell'}</button>
        ))}
      </div><button type="button" className="text-label text-brand hover:underline" onClick={() => { guideClearSkip(); setGuide('review'); }}>Guide me</button></div>
      {funding.needsFunding && <div className="mt-4"><FundAccountNotice onFund={funding.fund} funding={funding.funding} /></div>}
      <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (!ready) { w.open(); return; } if (okQty && okPrice && !over) { setReview(true); setGuide((g) => (g === 'review' ? 'confirm' : g)); } }}>
        <div className="relative">
          <div className={`${box} rounded-t-card`}>
            <div data-tour="order-price" className="min-w-0 flex-1"><label htmlFor="o-price" className="text-[14px] font-medium text-fg-muted">Limit price</label>
              <input id="o-price" className={inputCls} inputMode="decimal" placeholder="0.00" disabled={!ready} aria-invalid={!!price && !okPrice} value={price} onChange={(e) => { setPrice(e.target.value.trim()); setReview(false); }} /></div>
            <span className={pill}>DUSD</span>
          </div>
          <button type="button" onClick={flip} aria-label={`Switch to ${side === 'BUY' ? 'sell' : 'buy'}`} className="absolute left-1/2 top-1/2 z-10 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill border-[3px] border-surface-card bg-surface-raised text-fg"><ArrowDownUp className="size-4" aria-hidden /></button>
          <div className={`${box} mt-0.5 rounded-b-card`}>
            <div data-tour="order-qty" className="min-w-0 flex-1"><label htmlFor="o-qty" className="text-[14px] font-medium text-fg-muted">Quantity ({units})</label>
              <input id="o-qty" className={inputCls} inputMode="numeric" placeholder="0" disabled={!ready} aria-invalid={(!!qty && !okQty) || over} value={qty} onChange={(e) => { setQty(e.target.value.trim()); setReview(false); }} /></div>
            <span className={pill}>{ticker}</span>
          </div>
        </div>
        <p className="num mt-3 text-label text-fg-muted">
          {ready ? (av ? (side === 'BUY' ? `Available: ${dusd(av.dusdAvailable)}` : `Available: ${shares(av.sharesAvailable)} ${ticker}`) : 'Reading on-chain balance…') : `Offering price ${dusd(refPrice)}`}
        </p>
        {ref && (
          <p className="num mt-1 text-label text-fg-muted">
            {ref.source === 'ORACLE' ? `Live ${ref.oracle?.symbol} reference` : ref.source === 'LAST_TRADE' ? 'Last trade' : 'Offering price'} {dusd(ref.reference)} · allowed {dusd(ref.low)} to {dusd(ref.high)}{' '}
            <button type="button" className="text-brand underline" disabled={!ready} onClick={() => { setPrice(dusdExact(ref.reference)); setReview(false); }}>Use</button>
          </p>
        )}
        {ref?.note && <p className="mt-1 text-label text-warning">{ref.note}</p>}
        {outOfBand && ref && <p role="alert" className={`mt-1 text-label ${blocked ? 'text-danger-fg' : 'text-warning'}`}>{blocked ? 'This price is outside the allowed range, so the order would be refused. Check for a typo.' : 'This price is far from the reference price. Double-check before you continue.'}</p>}
        {qty && !okQty && <p role="alert" className="mt-1 text-label text-danger-fg">Enter a whole number of {units}.</p>}
        {over && <p role="alert" className="mt-1 text-label text-danger-fg">{side === 'BUY' ? 'Exceeds your available DUSD.' : `Exceeds your available ${units}.`}</p>}
        <div data-tour="order-total" className="mt-3 flex justify-between text-body-sm font-medium"><span className="text-fg-muted">Estimated total</span><span className="num">{total !== null ? dusd(total) : '—'}</span></div>
        {!review ? (
          <button data-tour="order-submit" type="submit" disabled={ready && (!okQty || !okPrice || over || blocked || funding.needsFunding)} className="mt-4 flex h-[52px] w-full items-center justify-center rounded-[8px] bg-fg text-[18px] font-medium text-canvas transition-opacity hover:opacity-90 disabled:opacity-40">{ready ? 'Review order' : 'Connect wallet'}</button>
        ) : (
          <div data-tour="order-review" className="mt-4 space-y-3 rounded-card bg-canvas p-4">
            <p className="text-body-sm"><strong>{side === 'BUY' ? 'Buy' : 'Sell'} {shares(qty)} {ticker}</strong> at up to / at least <span className="num">{dusd(parseUnits(price, PAYMENT_DECIMALS))}</span> each. If it crosses the book it matches immediately, but <strong>a match is not a completed trade</strong> — both parties then sign settlement in their wallets.</p>
            <div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => { setReview(false); setGuide((g) => (g === 'confirm' ? 'review' : g)); }}>Edit</Button><Button type="button" className="flex-1" loading={isLoading} onClick={submit}>Confirm {side === 'BUY' ? 'buy' : 'sell'} order</Button></div>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-body-sm text-danger-fg">{error}</p>}
      </form>
    </div>
  );
}
