'use client';
import { Check, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { EXCHANGE_CONTRACT_ID, expertContract, expertTx, SAMPLE_SETTLEMENT_HASH, short } from './chain';
import { Section } from './primitives';

export function VerifyBand() {
  const [copied, setCopied] = useState(false);
  const copy = () => { void navigator.clipboard?.writeText(EXCHANGE_CONTRACT_ID).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => undefined); };
  return (
    <div className="relative overflow-hidden bg-accent text-white" id="verify">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(rgb(255_255_255/.35)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.35)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(70%_100%_at_70%_50%,black,transparent)]" />
      <Section className="relative py-16" label="Verify on the ledger">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-balance text-[clamp(1.75rem,3.4vw,2.875rem)] font-medium leading-[1.06] tracking-[-0.04em]">Don’t take our word for it. Check the ledger.</h2>
            <p className="mt-4 max-w-md text-body text-white/80">Every confirmed subscription and settlement has a Stellar transaction. The exchange contract is public, has no admin and settles each trade ID only once.</p>
            <div className="mt-6 flex flex-wrap gap-3 text-body-sm">
              <a className="rounded-pill bg-white px-4 py-2 font-medium text-on-brand hover:bg-accent-100" href={expertContract(EXCHANGE_CONTRACT_ID)} target="_blank" rel="noreferrer">View the exchange contract ↗</a>
              <a className="rounded-pill px-4 py-2 ring-1 ring-inset ring-white/40 hover:bg-white/10" href={expertTx(SAMPLE_SETTLEMENT_HASH)} target="_blank" rel="noreferrer">See a settled test trade ↗</a>
            </div>
          </div>
          <motion.div initial={{ opacity: 0, x: 32 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="rounded-lg bg-black/30 p-4 ring-1 ring-inset ring-white/15">
            <p className="text-label text-white/70">Exchange contract · Stellar Testnet</p>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-md bg-black/40 px-3 py-2.5">
              <code className="num truncate text-body-sm" title={EXCHANGE_CONTRACT_ID}>{short(EXCHANGE_CONTRACT_ID)}</code>
              <button type="button" onClick={copy} className="flex items-center gap-1.5 text-label text-white/80 hover:text-white" aria-label="Copy exchange contract ID">{copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <p className="mt-4 text-label text-white/70">Sample settlement · ledger 6384108</p>
            <div className="mt-2 rounded-md bg-black/40 px-3 py-2.5"><code className="num text-body-sm">{short(SAMPLE_SETTLEMENT_HASH)}</code></div>
          </motion.div>
        </div>
      </Section>
    </div>
  );
}
