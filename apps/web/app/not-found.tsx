import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="num text-display-l font-medium text-brand">404</p>
        <h1 className="text-heading-s font-medium">This page doesn&apos;t exist</h1>
        <Button asChild variant="secondary"><Link href="/">Back to Equora</Link></Button>
      </div>
    </main>
  );
}
