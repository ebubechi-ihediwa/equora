import Link from 'next/link';
import { DemoNotice } from '@/components/shared/demo-notice';
import { Wordmark } from '@/components/shared/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Link href="/" aria-label="Equora home"><Wordmark /></Link>
      <div className="flex flex-col gap-6 rounded-lg border border-border bg-surface-card p-6">{children}</div>
      <DemoNotice compact />
    </main>
  );
}
