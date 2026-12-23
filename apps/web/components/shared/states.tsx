import { AlertTriangle, Inbox, Loader2, WifiOff } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Every data view must be able to show these four states: loading, empty, error, populated (User Journey §17). */

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }: { icon?: React.ElementType; title: string; description?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div role="status" className={cn('flex flex-col items-center gap-3 rounded-card border border-dashed border-border px-6 py-12 text-center', className)}>
      <div className="flex size-12 items-center justify-center rounded-lg bg-brand-tile text-brand"><Icon className="size-6" aria-hidden /></div>
      <h3 className="text-body font-semibold">{title}</h3>
      {description && <p className="max-w-sm text-body-sm text-fg-tertiary">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, offline }: { title?: string; message?: string; onRetry?: () => void; offline?: boolean }) {
  const Icon = offline ? WifiOff : AlertTriangle;
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card border border-danger/40 bg-danger/5 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-lg bg-danger/15 text-danger-fg"><Icon className="size-6" aria-hidden /></div>
      <h3 className="text-body font-semibold">{title}</h3>
      {message && <p className="max-w-sm text-body-sm text-fg-tertiary">{message}</p>}
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-12 text-body-sm text-fg-tertiary">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {label}…
    </div>
  );
}

export const CardSkeleton = () => (
  <div className="flex flex-col gap-4 rounded-card border border-border bg-surface-card p-5" aria-hidden>
    <div className="flex items-center gap-3"><Skeleton className="size-10 rounded-md" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div></div>
    <Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-4/5" /><Skeleton className="h-8 w-full" />
  </div>
);
