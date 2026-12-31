'use client';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { assetWords, totalCost } from '@equora/shared';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useAccountFunding } from '@/features/wallet/hooks/use-account-funding';
import { FundAccountNotice } from '@/features/wallet/components/fund-account-notice';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import { signTransactionXdr, normalizeWalletError } from '@/features/wallet/services/wallet-kit';
import { dusd, shares as fmtShares } from './format';
import { useMyEligibilityQuery, useRequestEligibilityMutation, useSubmitSignedMutation, useSubscribeMutation, type OfferingDto } from './market-api';
import { TxTracker } from './tx-tracker';

/** Subscription: server prepares → wallet signs → server relays → ledger confirms. The UI never claims success early. */
export function SubscribeCard({ o }: { o: OfferingDto }) {
  const w = useWallet();
  const words = assetWords(o.company?.assetClass);
  const project = words.entity === 'Project';
  const { data: elig } = useMyEligibilityQuery();
  const [requestElig, { isLoading: requesting }] = useRequestEligibilityMutation();
  const [subscribe] = useSubscribeMutation();
  const [submitSigned] = useSubmitSignedMutation();
  const [qty, setQty] = useState(o.minimumSubscription ?? '1');
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'signing' | 'submitting'>('idle');
  const [txId, setTxId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const attempt = useRef<{ key: string; qty: string } | null>(null);

  const mine = elig?.find((e) => e.walletAddress === w.address);
  const valid = /^[1-9]\d{0,9}$/.test(qty);
  const cost = useMemo(() => (valid ? totalCost(BigInt(qty), BigInt(o.pricePerShare)) : null), [valid, qty, o.pricePerShare]);
  const open = o.status === 'OPEN';
  const ready = w.status === 'connected' && w.isVerified && w.canTransact;
  const funding = useAccountFunding();

  async function run() {
    if (!w.address || !valid) return;
    setError(null); setPhase('preparing');
    if (!attempt.current || attempt.current.qty !== qty) attempt.current = { key: crypto.randomUUID(), qty };
    try {
      const prep = await subscribe({ offeringId: o.id, walletAddress: w.address, shares: qty, idempotencyKey: attempt.current.key }).unwrap();
      const tx = prep.transaction;
      if (!tx) throw new Error('No transaction returned.');
      setTxId(tx.id);
      if (tx.status === 'AWAITING_SIGNATURE' && tx.xdr) {
        setPhase('signing');
        const signedXdr = await signTransactionXdr(tx.xdr, w.address);
        setPhase('submitting');
        await submitSigned({ id: tx.id, signedXdr }).unwrap();
      }
      attempt.current = null; setPhase('idle');
      toast.info('Submitted to Stellar Testnet. Waiting for confirmation.');
    } catch (e) {
      setPhase('idle');
      const api = e as { code?: string; message?: string };
      const msg = api?.code ? (api.message ?? 'Request failed.') : normalizeWalletError(e).message;
      setError(msg); setTxId(null);
      if (api?.code === 'TRANSACTION_EXPIRED') attempt.current = null;
    }
  }

  return (
    <Card>
      <div className="space-y-1"><CardTitle>Subscribe</CardTitle><CardDescription>{project ? 'Back this project with newly issued supporter tokens, paid in DUSD straight to its maintainers. Tokens are not equity and give no ownership or financial return.' : 'Buy newly issued demo shares directly from the issuer, paid in DUSD.'}</CardDescription></div>
      {!open ? <p className="text-body-sm text-fg-tertiary">This offering is not open for subscription.</p> : !ready ? (
        <div className="space-y-3"><p className="text-body-sm text-fg-tertiary">Connect and verify your Testnet wallet to subscribe.</p><Button onClick={w.open}>Connect wallet</Button></div>
      ) : funding.needsFunding ? (
        <FundAccountNotice onFund={funding.fund} funding={funding.funding} />
      ) : !mine || mine.eligibilityStatus !== 'APPROVED' ? (
        <div className="space-y-3">
          <p className="text-body-sm text-fg-tertiary">
            {!mine ? `Your wallet must be approved as an eligible demo investor before it can hold these ${words.units}.`
              : mine.eligibilityStatus === 'PENDING' ? 'Your eligibility request is awaiting admin approval.' : `Eligibility ${mine.eligibilityStatus.toLowerCase()}${mine.reason ? `: ${mine.reason}` : ''}.`}
          </p>
          {!mine && <Button loading={requesting} onClick={() => w.address && requestElig({ walletAddress: w.address })}>Request eligibility</Button>}
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <Field id="qty" label={words.units.charAt(0).toUpperCase() + words.units.slice(1)} hint={`Min ${fmtShares(o.minimumSubscription ?? '1')} · Max ${fmtShares(o.maximumSubscription ?? o.totalShares)}`} error={qty && !valid ? `Enter a whole number of ${words.units}.` : undefined}>
            <Input id="qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.trim())} invalid={!!qty && !valid} />
          </Field>
          <dl className="space-y-1 rounded-md bg-surface-deep p-3 text-body-sm">
            <div className="flex justify-between"><dt className="text-fg-muted">Price per {words.unit}</dt><dd className="num">{dusd(o.pricePerShare)}</dd></div>
            <div className="flex justify-between font-medium"><dt>Total cost</dt><dd className="num">{cost !== null ? dusd(cost) : '—'}</dd></div>
          </dl>
          {error && <p role="alert" className="text-body-sm text-danger-fg">{error}</p>}
          <Button type="submit" className="w-full" disabled={!valid || phase !== 'idle'} loading={phase !== 'idle'}>
            {phase === 'preparing' ? 'Preparing transaction…' : phase === 'signing' ? 'Approve in your wallet…' : phase === 'submitting' ? 'Submitting…' : 'Subscribe'}
          </Button>
        </form>
      )}
      {txId && <TxTracker id={txId} />}
    </Card>
  );
}
