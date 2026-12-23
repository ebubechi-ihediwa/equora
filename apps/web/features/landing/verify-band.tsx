'use client';
import { Check, Coins, Copy, Landmark, PieChart, Wallet } from 'lucide-react';
import { useState } from 'react';
import { CONTRACT_TABS, expertContract, expertTx, SAMPLE_SETTLEMENT_HASH } from './chain';
import { Section } from './primitives';

const W = 560, H = 440;
const TILES = [
  { x: 280, y: 52, label: 'DUSD token', Icon: Coins },
  { x: 70, y: 112, label: 'Buyer wallet', Icon: Wallet },
  { x: 70, y: 332, label: 'Seller wallet', Icon: Wallet },
  { x: 490, y: 112, label: 'Equity token', Icon: PieChart },
  { x: 490, y: 332, label: 'Stellar ledger', Icon: Landmark },
] as const;

/** The contract hub: a large exchange chip wired to every party it touches. */
function Hub() {
  const pct = (v: number, t: number) => `${(v / t) * 100}%`;
  return (
    <div className="relative mx-auto w-full max-w-[36rem]" style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label="The Equora exchange contract connects the buyer wallet, seller wallet, DUSD token, equity token and the Stellar ledger.">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden>
        <g fill="none" stroke="rgb(255 255 255 / .38)" strokeWidth="1.2">
          <path d="M280 116 V120" /><path d="M70 178 V190 H196" /><path d="M70 294 V250 H196" /><path d="M490 178 V190 H364" /><path d="M490 294 V250 H364" />
        </g>
        <g stroke="rgb(255 255 255 / .4)" strokeWidth="1.2">{[200, 214, 228, 242].map((y) => <g key={y}><path d={`M184 ${y} H196`} /><path d={`M364 ${y} H376`} /></g>)}</g>
        <g fill="white">{[[70, 178], [70, 294], [490, 178], [490, 294]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.5" />)}</g>
      </svg>
      <div className="absolute flex items-center justify-center rounded-[26px] bg-white/10 ring-1 ring-inset ring-white/30 backdrop-blur-sm" style={{ left: pct(196, W), top: pct(120, H), width: pct(168, W), height: pct(200, H) }}>
        <div className="flex size-[78%] flex-col items-center justify-center gap-3 rounded-[18px] bg-gradient-to-b from-white to-accent-100 shadow-[0_12px_30px_-8px_rgb(20_10_80/.55)]">
          <svg aria-hidden viewBox="0 0 16 16" className="w-[34%] text-on-brand"><rect x="1" y="2" width="14" height="2.6" rx="1.3" fill="currentColor" /><rect x="1" y="6.7" width="9.5" height="2.6" rx="1.3" fill="currentColor" /><rect x="1" y="11.4" width="14" height="2.6" rx="1.3" fill="currentColor" /></svg>
          <span className="text-[clamp(11px,1.5vw,16px)] font-semibold uppercase leading-none tracking-[0.28em] text-accent">Equora</span>
        </div>
      </div>
      {TILES.map(({ x, y, label, Icon }) => (
        <div key={label} className="absolute flex -translate-x-1/2 flex-col items-center gap-1.5" style={{ left: pct(x, W), top: pct(y - 38, H) }}>
          <div className="flex size-[clamp(48px,6.4vw,76px)] items-center justify-center rounded-[18px] bg-white/12 text-white ring-1 ring-inset ring-white/30 backdrop-blur-sm"><Icon className="size-[42%]" aria-hidden /></div>
          <span className="hidden whitespace-nowrap text-label text-white/85 sm:block">{label}</span>
        </div>
      ))}
    </div>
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
          <div className="hidden md:block"><Hub /></div>
        </div>
      </Section>
    </div>
  );
}
