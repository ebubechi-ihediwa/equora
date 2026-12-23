'use client';
import { useWallet } from '@/features/wallet/hooks/use-wallet';
import type { usePortfolioScope } from './use-portfolio-scope';

type Scope = ReturnType<typeof usePortfolioScope>;
const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/** Says whose balance is on screen, and lets people switch between the connected wallet and all of theirs. */
export function ScopeNote({ s }: { s: Pick<Scope, 'address' | 'connected' | 'walletCount' | 'scope' | 'setScope' | 'verified'> }) {
  const w = useWallet();
  const toggle = s.walletCount > 1 || s.address ? (
    <button type="button" className="text-brand hover:underline" onClick={() => s.setScope(s.scope === 'all' ? 'wallet' : 'all')}>
      {s.scope === 'all' || !s.connected ? (s.connected ? 'Show connected wallet only' : '') : 'Show all my wallets'}
    </button>
  ) : null;
  let text: string;
  if (!s.connected) text = `Across all your verified wallets (${s.walletCount || 0}). Connect a wallet to see one.`;
  else if (s.address) text = `Wallet ${short(s.address)}`;
  else text = `Across all your verified wallets (${s.walletCount})`;
  const warn = s.connected && !s.verified ? 'This wallet is not verified for your account, so it shows no balances.' : s.connected && w.networkState === 'mismatch' ? 'Your wallet is on the wrong network.' : null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 text-label text-fg-muted" data-testid="scope-note">
      <span className="num">{text}</span>{toggle && <span aria-hidden>·</span>}{toggle}
      {warn && <span className="basis-full text-warning">{warn}</span>}
    </div>
  );
}
