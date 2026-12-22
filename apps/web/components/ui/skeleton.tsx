import { cn } from '@/lib/utils';

export const Skeleton = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div aria-hidden className={cn('animate-shimmer rounded-md bg-[linear-gradient(90deg,var(--color-surface-raised)_25%,var(--color-border)_50%,var(--color-surface-raised)_75%)] bg-[length:200%_100%]', className)} {...p} />
);
