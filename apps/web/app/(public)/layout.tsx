import Link from 'next/link';
import { DemoNotice } from '@/components/shared/demo-notice';
import { PublicHeader } from '@/components/layout/public-header';
import { Wordmark } from '@/components/shared/logo';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main id="main" className="flex-1 pt-16">{children}</main>
      <footer className="relative overflow-hidden border-t border-border [background:radial-gradient(90%_120%_at_50%_0%,var(--color-canvas)_0%,var(--color-canvas)_62%,var(--color-brand-shade-10)_80%,var(--color-brand-shade-8)_92%,var(--color-brand-shade-6)_100%)]">
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-14 sm:px-6">
          <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
            <div className="space-y-3"><Wordmark /><p className="max-w-xs text-body-sm text-fg-tertiary">Own a piece of what comes next. A Stellar Testnet demo of tokenised equity.</p></div>
            {[
              ['Explore', [['Companies', '/companies'], ['How it works', '/#how'], ['Contracts', '/#contracts']]],
              ['Account', [['Sign in', '/login'], ['Get started', '/register'], ['List your company', '/register?role=ISSUER']]],
              ['Trust', [['Security', '/#trust'], ['Verify on the ledger', '/#verify'], ['Back to top', '#main']]],
            ].map(([h, links]) => (
              <nav key={h as string} aria-label={h as string}>
                <p className="mb-3 text-label font-medium text-fg">{h as string}</p>
                <ul className="space-y-2 text-body-sm text-fg-tertiary">{(links as string[][]).map(([t, href]) => <li key={t}><Link href={href as string} className="hover:text-fg">{t}</Link></li>)}</ul>
              </nav>
            ))}
          </div>
          <div className="mt-12 space-y-4 border-t border-border/60 pt-6">
            <DemoNotice />
            <p className="text-label text-fg-muted">Equora is a hackathon demo, not a bank, broker or exchange. Companies are fictional; equity tokens and DUSD have no monetary value and confer no legal ownership. Not independently audited.</p>
            <div className="flex items-center justify-between pt-2 text-label text-fg-muted"><span>© Equora 2026</span><Link href="#main" className="hover:text-fg">Back to top ↑</Link></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
