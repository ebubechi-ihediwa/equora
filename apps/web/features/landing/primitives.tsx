import { cn } from '@/lib/utils';

/** Section frame: constrained rail, generous vertical rhythm. */
export function Section({ id, className, children, label }: { id?: string; className?: string; children: React.ReactNode; label?: string }) {
  return (
    <section id={id} aria-label={label} className={cn('scroll-mt-20 px-[clamp(20px,3vw,40px)]', className)}>
      <div className="mx-auto max-w-[84rem]">{children}</div>
    </section>
  );
}

/** Two-tone heading: the lead clause is bright, the continuation recedes (tight tracking, weight 500). */
export function Heading({ lead, rest, as: Tag = 'h2', className }: { lead: string; rest?: string; as?: 'h1' | 'h2'; className?: string }) {
  return (
    <Tag className={cn('text-balance text-[clamp(1.75rem,3.4vw,2.875rem)] font-medium leading-[1.06] tracking-[-0.04em]', className)}>
      {lead} {rest && <span className="text-fg-muted">{rest}</span>}
    </Tag>
  );
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('mb-4 text-label font-medium uppercase tracking-[0.12em] text-fg-muted', className)}>{children}</p>;
}

/** Hairline card: inset ring instead of a border, small radius, no heavy shadow. */
export function HairCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <article className={cn('relative overflow-hidden rounded-card bg-surface-card ring-1 ring-inset ring-border', className)}>{children}</article>;
}

/** Tag for every illustrative (non-live) mock so nothing reads as real market data. */
export function Illustrative() {
  return <span className="rounded-pill bg-surface-deep px-2 py-0.5 text-micro text-fg-muted ring-1 ring-inset ring-border">Illustrative</span>;
}
