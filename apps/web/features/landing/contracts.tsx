'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { CountUp } from './reveal';
import { Eyebrow, Section } from './primitives';

const TABS = {
  'equity-token': { file: 'equity-token/src/lib.rs', blurb: 'SEP-41 token. With restricted = true it is an equity token: an on-chain allowlist, minter-only issuance and a pause switch. Without it, it is the DUSD demo dollar.', code: [
    ['k', 'pub fn '], ['f', 'set_eligible'], ['', '(e: Env, who: Address, eligible: bool)\n'], ['k', 'pub fn '], ['f', 'mint'], ['', '(e: Env, minter: Address, to: Address, amount: i128)\n'], ['k', 'pub fn '], ['f', 'transfer'], ['', '(e: Env, from: Address, to: Address, amount: i128)\n'], ['c', '// transfers to a wallet that is not eligible are refused'],
  ] },
  offering: { file: 'offering/src/lib.rs', blurb: 'Fixed-price primary sale. One call pulls DUSD to the issuer’s treasury and mints the shares, guarded against over-allocation and min/max limits.', code: [
    ['k', 'pub fn '], ['f', 'subscribe'], ['', '(e: Env, investor: Address, shares: i128) -> i128\n'], ['k', 'pub fn '], ['f', 'remaining'], ['', '(e: Env) -> i128\n'], ['k', 'pub fn '], ['f', 'is_open'], ['', '(e: Env) -> bool\n'], ['c', '// the investor must authorise their own subscription'],
  ] },
  exchange: { file: 'exchange/src/lib.rs', blurb: 'Atomic settlement of a matched trade. Buyer and seller both authorise the exact arguments; both transfers happen or neither does; a trade ID settles once. There is no admin.', code: [
    ['k', 'pub fn '], ['f', 'settle_trade'], ['', '(\n  e: Env, trade_id: BytesN<32>,\n  buyer: Address, seller: Address,\n  equity_token: Address, payment_token: Address,\n  quantity: i128, price: i128,\n)\n'], ['k', 'pub fn '], ['f', 'is_settled'], ['', '(e: Env, trade_id: BytesN<32>) -> bool'],
  ] },
} as const;
type Tab = keyof typeof TABS;
const COLOUR: Record<string, string> = { k: 'text-syntax-key', f: 'text-syntax-fn', c: 'text-fg-muted' };

export function Contracts() {
  const [tab, setTab] = useState<Tab>('exchange');
  const t = TABS[tab];
  return (
    <div id="contracts" className="scroll-mt-20 bg-code-bg py-20 text-white">
      <Section label="Smart contracts">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <Eyebrow>For developers</Eyebrow>
            <h2 className="text-balance text-[clamp(1.9rem,2.9vw,2.9rem)] font-medium leading-[1.08] tracking-[-0.035em]">Contracts you can <span className="text-brand">read.</span></h2>
            <p className="mt-4 max-w-md text-body text-fg-secondary">Three small Soroban contracts do the work that has to be trustworthy. The app around them is a convenience; the ledger is the record.</p>
          </div>
          <dl className="grid grid-cols-3 gap-4">
            {([[3, 'contracts'], [17, 'contract tests'], [0, 'admin keys on the exchange']] as const).map(([v, l]) => <div key={l} className="border-l border-border pl-4"><dt className="num text-[clamp(2.5rem,4vw,3.75rem)] font-medium leading-none tracking-[-0.04em]"><CountUp to={v} /></dt><dd className="mt-2 text-label text-fg-muted">{l}</dd></div>)}
          </dl>
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <ol className="mb-6 space-y-4">
              {[['01', 'Your wallet', 'Buyer and seller each authorise the exact settlement.'], ['02', 'The exchange contract', 'Checks both approvals, then swaps both sides or neither.'], ['03', 'The ledger', 'Records the result; Equora only reports what it finds there.']].map(([n, t, d]) => <li key={n} className="flex gap-4"><span className="num text-label text-brand">{n}</span><div><p className="text-body font-medium">{t}</p><p className="text-body-sm text-fg-tertiary">{d}</p></div></li>)}
            </ol>
            <svg viewBox="0 0 420 150" className="w-full max-w-md" role="img" aria-label="Buyer and seller wallets converge on the exchange contract, which writes to the ledger.">
              <g fill="none" stroke="var(--color-brand)" strokeWidth="1.4"><path d="M92 28 C170 28 170 75 232 75" /><path d="M92 122 C170 122 170 75 232 75" /><path d="M300 75 H330" strokeDasharray="3 4" /></g>
              <g fill="rgb(255 255 255 / .08)" stroke="rgb(255 255 255 / .3)"><rect x="8" y="10" width="84" height="36" rx="8" /><rect x="8" y="104" width="84" height="36" rx="8" /><rect x="232" y="55" width="68" height="40" rx="8" /><rect x="330" y="55" width="82" height="40" rx="8" /></g>
              <g fill="white" fontSize="11" textAnchor="middle"><text x="50" y="33">Buyer</text><text x="50" y="127">Seller</text><text x="266" y="79">Exchange</text><text x="371" y="79">Ledger</text></g>
            </svg>
          </div>
          <div className="overflow-hidden rounded-lg bg-code-surface ring-1 ring-inset ring-border">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
              <span aria-hidden className="flex gap-1.5"><i className="size-2.5 rounded-pill bg-border" /><i className="size-2.5 rounded-pill bg-border" /><i className="size-2.5 rounded-pill bg-border" /></span>
              <div role="tablist" aria-label="Contracts" className="ml-3 flex gap-1">
                {(Object.keys(TABS) as Tab[]).map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`relative rounded-sm px-2.5 py-1 text-label ${tab === k ? 'text-fg' : 'text-fg-muted hover:text-fg'}`}>{tab === k && <motion.span layoutId="contract-tab" className="absolute inset-0 rounded-sm bg-surface-raised" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}<span className="relative">{k}</span></button>)}
              </div>
              <span className="num ml-auto hidden text-micro text-fg-muted sm:block">{t.file}</span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                <pre className="num min-h-48 overflow-x-auto p-5 text-body-sm leading-7" aria-label={`${tab} contract interface`}><code>{t.code.map(([c, s], i) => <span key={i} className={COLOUR[c]}>{s}</span>)}</code></pre>
                <p className="border-t border-border px-5 py-3 text-label text-fg-tertiary">{t.blurb}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Section>
    </div>
  );
}
