'use client';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { CONTRACT_TABS, expertContract, expertTx, SAMPLE_SETTLEMENT_HASH } from './chain';
import { Section } from './primitives';

/** The contract hub: orthogonal connectors from the exchange to everything it touches. */
function Hub() {
  const node = (x: number, y: number, label: string) => (
    <g key={label}><rect x={x} y={y} width="132" height="40" rx="8" fill="rgb(255 255 255 / .1)" stroke="rgb(255 255 255 / .35)" /><text x={x + 66} y={y + 25} textAnchor="middle" fontSize="12.5" fill="white" fontWeight="500">{label}</text></g>
  );
  return (
    <svg viewBox="0 0 520 300" className="mx-auto w-full max-w-[34rem]" role="img" aria-label="The exchange contract connects the buyer wallet, seller wallet, DUSD token and equity token.">
      <g fill="none" stroke="rgb(255 255 255 / .55)" strokeWidth="1.2" strokeDasharray="3 4">
        <path d="M152 40 H210 V120 H228" /><path d="M152 260 H210 V180 H228" /><path d="M368 40 H310 V120 H292" /><path d="M368 260 H310 V180 H292" />
      </g>
      {node(20, 20, 'Buyer wallet')}{node(20, 240, 'Seller wallet')}{node(368, 20, 'DUSD token')}{node(368, 240, 'Equity token')}
      <rect x="228" y="108" width="64" height="84" rx="10" fill="rgb(3 5 0 / .55)" stroke="white" strokeOpacity=".7" />
      <text x="260" y="146" textAnchor="middle" fontSize="11" fill="white" fontWeight="700" letterSpacing="2">EQUORA</text>
      <text x="260" y="164" textAnchor="middle" fontSize="9" fill="white" opacity=".75">exchange</text>
    </svg>
  );
}

export function VerifyBand() {
  const [tab, setTab] = useState<(typeof CONTRACT_TABS)[number]['key']>('Exchange');
  const [copied, setCopied] = useState(false);
  const cur = CONTRACT_TABS.find((t) => t.key === tab) ?? CONTRACT_TABS[0];
  const copy = () => { void navigator.clipboard?.writeText(cur.id).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => undefined); };
  return (
    <div className="relative overflow-hidden bg-accent text-white" id="verify">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(rgb(255_255_255/.35)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.35)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(70%_100%_at_75%_50%,black,transparent)]" />
      <Section className="relative py-[72px]" label="Verify on the ledger">
        <div className="grid gap-12 md:grid-cols-[1fr_1.05fr] md:items-center">
          <div>
            <h2 className="text-balance text-[clamp(1.9rem,2.9vw,2.9rem)] font-medium leading-[1.08] tracking-[-0.035em]">Check it on the ledger yourself.</h2>
            <p className="mt-4 max-w-md text-body text-white/80">The contracts are public. Pick one, copy its ID and look it up on Stellar Expert. The exchange has no admin and settles each trade ID once.</p>
            <div role="tablist" aria-label="Contracts" className="mt-7 flex flex-wrap gap-2">
              {CONTRACT_TABS.map((t) => <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`flex h-10 items-center rounded-[6px] px-3.5 text-body-sm font-medium transition-colors ${tab === t.key ? 'bg-white text-on-brand' : 'bg-white/10 text-white hover:bg-white/20'}`}>{t.key}</button>)}
            </div>
            <div className="mt-3 max-w-lg rounded-md bg-black/35 p-3.5 ring-1 ring-inset ring-white/15">
              <p className="text-label text-white/70">{cur.label} · Stellar Testnet</p>
              <div className="mt-2 flex items-center justify-between gap-3 rounded-[6px] bg-black/40 px-3.5 py-3">
                <code className="num truncate text-body-sm" title={cur.id}><span className="text-white/50">$ </span>{cur.id.slice(0, 8)}…{cur.id.slice(-8)}</code>
                <button type="button" onClick={copy} className="flex items-center gap-1.5 text-label text-white/80 hover:text-white" aria-label={`Copy ${cur.label} ID`}>{copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}{copied ? 'Copied' : 'Copy'}</button>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3 text-body-sm">
              <a className="rounded-pill bg-white px-4 py-2 font-medium text-on-brand hover:bg-accent-100" href={expertContract(cur.id)} target="_blank" rel="noreferrer">Open on Stellar Expert ↗</a>
              <a className="rounded-pill px-4 py-2 ring-1 ring-inset ring-white/40 hover:bg-white/10" href={expertTx(SAMPLE_SETTLEMENT_HASH)} target="_blank" rel="noreferrer">See a settled test trade ↗</a>
            </div>
          </div>
          <Hub />
        </div>
      </Section>
    </div>
  );
}
