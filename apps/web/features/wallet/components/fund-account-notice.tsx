'use client';
import { Button } from '@/components/ui/button';

/** Shown in place of trade actions when the connected wallet's Stellar account has not been created on Testnet yet. */
export function FundAccountNotice({ onFund, funding }: { onFund: () => void; funding: boolean }) {
  return (
    <div role="alert" className="space-y-3 rounded-card bg-warning/10 p-4 text-body-sm ring-1 ring-inset ring-warning/30">
      <p className="font-medium">This wallet&apos;s Stellar account doesn&apos;t exist on Testnet yet.</p>
      <p className="text-fg-secondary">It can show balances, but it can&apos;t sign a trade until the account is created. Funding is free Testnet XLM and takes a few seconds.</p>
      <Button size="sm" loading={funding} onClick={onFund}>Fund account</Button>
    </div>
  );
}
