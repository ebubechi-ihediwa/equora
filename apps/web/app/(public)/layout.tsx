import { DemoNotice } from '@/components/shared/demo-notice';
import { PublicHeader } from '@/components/layout/public-header';
import { Wordmark } from '@/components/shared/logo';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t border-border bg-surface-sidebar">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <Wordmark /><p className="text-label text-fg-muted">Own a piece of what comes next.</p>
          </div>
          <DemoNotice />
        </div>
      </footer>
    </div>
  );
}
