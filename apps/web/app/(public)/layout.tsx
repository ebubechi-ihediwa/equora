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
        <div className="mx-auto max-w-[84rem] px-[clamp(20px,3vw,40px)] pt-16">
          <div className="grid gap-12 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
            <div className="space-y-5">
              <Wordmark />
              <p className="max-w-[18rem] text-body-sm text-fg-tertiary">Own a piece of what comes next. A Stellar Testnet demo of tokenised equity.</p>
              <Link href="/register" className="inline-flex h-10 items-center rounded-sm bg-fg px-4 text-body-sm font-medium text-canvas transition-opacity hover:opacity-90">Get started</Link>
            </div>
            {[
              ['Product', [['Companies', '/companies'], ['Markets', '/markets'], ['Portfolio', '/portfolio'], ['Activity', '/activity']]],
              ['Solutions', [['Investors', '/register'], ['Issuers', '/register?role=ISSUER'], ['Reviewers', '/#trust']]],
              ['Developers', [['Smart contracts', '/#contracts'], ['Verify on the ledger', '/#verify'], ['How settlement works', '/#how']]],
              ['Company', [['Sign in', '/login'], ['Create an account', '/register'], ['Security', '/#trust']]],
            ].map(([h, links]) => (
              <nav key={h as string} aria-label={h as string}>
                <p className="mb-4 text-label font-medium text-fg">{h as string}</p>
                <ul className="space-y-2.5 text-body-sm text-fg-tertiary">{(links as string[][]).map(([t, href]) => <li key={t}><Link href={href as string} className="transition-colors hover:text-fg">{t}</Link></li>)}</ul>
              </nav>
            ))}
          </div>
          <div className="mt-14 space-y-4 border-t border-border/60 pt-6">
            <DemoNotice />
            <p className="max-w-3xl text-label text-fg-muted">Equora is a hackathon demo, not a bank, broker or exchange. Companies are fictional; equity tokens and DUSD have no monetary value and confer no legal ownership. Not independently audited.</p>
            <div className="flex items-center justify-between text-label text-fg-muted"><span>© Equora 2026</span><Link href="#main" className="hover:text-fg">Back to top ↑</Link></div>
          </div>
        </div>
        <div aria-hidden className="pointer-events-none mt-6 select-none overflow-hidden text-center font-semibold uppercase leading-[0.8] tracking-[0.18em] text-[clamp(3.5rem,17vw,15rem)] text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/.16)] [mask-image:linear-gradient(to_bottom,black_35%,transparent)]">Equora</div>
      </footer>
    </div>
  );
}
