import { cn } from '@/lib/utils';

/** Compact mark for tight spaces (favicon-sized contexts). A stepped "E" built from three stacked equity bars. */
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

/** Primary logo: a widely tracked, all-caps wordmark with the three equity bars as the "E". */
export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn('inline-flex items-center gap-2.5', className)}>
    <svg aria-hidden viewBox="0 0 16 16" className="size-[18px]"><rect x="1" y="2" width="14" height="2.6" rx="1.3" className="fill-brand" /><rect x="1" y="6.7" width="9.5" height="2.6" rx="1.3" className="fill-brand" /><rect x="1" y="11.4" width="14" height="2.6" rx="1.3" className="fill-brand" /></svg>
    <span className="text-[15px] font-semibold uppercase leading-none tracking-[0.32em] text-fg">Equora</span>
  </span>
);
