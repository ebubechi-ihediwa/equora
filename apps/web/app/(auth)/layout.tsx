import { X } from 'lucide-react';
import Link from 'next/link';
import { DemoNotice } from '@/components/shared/demo-notice';
import { Wordmark } from '@/components/shared/logo';

/** Decorative brand panel (no photography: nothing here is a real customer or trade). */
function BrandPanel() {
  return (
    <aside aria-hidden className="relative hidden overflow-hidden bg-surface-deep md:block">
      <div className="absolute inset-0 [background-image:radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)] opacity-70" />
      <div className="absolute -left-24 top-1/4 size-[28rem] rounded-full bg-brand/15 blur-[120px]" />
      <div className="absolute -bottom-24 right-0 size-[26rem] rounded-full bg-accent/30 blur-[120px]" />
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full opacity-80">
        <defs>
          <linearGradient id="ab1" x1="0" x2="1"><stop offset="0" stopColor="var(--color-brand)" stopOpacity="0" /><stop offset=".5" stopColor="var(--color-brand)" stopOpacity=".5" /><stop offset="1" stopColor="var(--color-accent)" stopOpacity=".5" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-40 ${520 - i * 16} C 120 ${280 + i * 20}, 300 ${640 - i * 10}, 640 ${300 + i * 14}`} fill="none" stroke="url(#ab1)" strokeWidth={20 - i * 3} strokeLinecap="round" />)}
      </svg>
      <div className="relative flex h-full flex-col justify-between p-10">
        <Link href="/" aria-label="Equora home" className="w-fit"><Wordmark /></Link>
        <div className="max-w-sm">
          <p className="text-[clamp(1.75rem,2.6vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.04em]">Own a piece of <span className="text-fg-muted">what comes next.</span></p>
          <p className="mt-4 text-body-sm text-fg-tertiary">Subscribe to tokenised equity with your Stellar wallet, trade it, and verify every settlement on the ledger.</p>
        </div>
      </div>
    </aside>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-[1.05fr_1fr]">
      <BrandPanel />
      <main id="main" className="relative flex flex-col px-[clamp(20px,5vw,72px)] py-8">
        <div className="flex items-center justify-between md:justify-end">
          <Link href="/" aria-label="Equora home" className="md:hidden"><Wordmark /></Link>
          <Link href="/" aria-label="Close and return to the home page" className="flex size-10 items-center justify-center rounded-pill text-fg-secondary transition-colors hover:bg-surface-card hover:text-fg"><X className="size-6" aria-hidden /></Link>
        </div>
        <div className="mx-auto flex w-full max-w-[28rem] flex-1 flex-col justify-center gap-7 py-10">{children}</div>
        <div className="mx-auto w-full max-w-[28rem]"><DemoNotice compact /></div>
      </main>
    </div>
  );
}
