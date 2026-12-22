import { cn } from '@/lib/utils';

/** Original Equora mark: a stepped "E" built from three stacked equity bars. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} role="img" aria-label="Equora">
      <rect width="32" height="32" rx="8" className="fill-brand-tile" />
      <rect x="9" y="8" width="14" height="3.5" rx="1.75" className="fill-brand" />
      <rect x="9" y="14.25" width="10" height="3.5" rx="1.75" className="fill-brand" />
      <rect x="9" y="20.5" width="14" height="3.5" rx="1.75" className="fill-brand" />
    </svg>
  );
}
export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn('flex items-center gap-2.5', className)}><LogoMark /><span className="text-body-l font-semibold tracking-tight">Equora</span></span>
);
