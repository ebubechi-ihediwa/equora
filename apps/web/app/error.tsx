'use client';
import { ErrorState } from '@/components/shared/states';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="mx-auto max-w-lg px-4 py-20"><ErrorState title="This page hit an error" message={error.digest ? `Reference: ${error.digest}` : undefined} onRetry={reset} /></main>;
}
