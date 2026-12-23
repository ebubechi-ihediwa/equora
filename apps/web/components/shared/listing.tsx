import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/** Listing building blocks (layout adapted from a measured reference: bordered card, link rows on a shared grid). */
export function ListingCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('overflow-hidden rounded-[16px] bg-surface-card ring-1 ring-inset ring-border', className)}>{children}</div>;
}

/** 40px circular avatar: remote logo when given, initials otherwise. */
export function Avatar({ name, src }: { name: string; src?: string | null }) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-pill bg-brand-tile text-label font-semibold text-brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" /> : initials}
    </span>
  );
}

export function StatusPill({ tone = 'neutral', children }: { tone?: 'neutral' | 'success' | 'warning'; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-pill px-2.5 text-micro font-medium', tone === 'success' && 'bg-brand-tile text-brand', tone === 'warning' && 'bg-warning/15 text-warning', tone === 'neutral' && 'bg-surface-deep text-fg-secondary ring-1 ring-inset ring-border')}>
      {children}
    </span>
  );
}

/** Header row: 48px, hairline below, muted 15px labels (not sticky). */
export function ListHead({ cols, children }: { cols: string; children: React.ReactNode }) {
  return <div role="row" className={cn('grid h-12 items-center gap-4 border-b border-border px-4 text-body-sm font-medium text-fg-muted', cols)}>{children}</div>;
}

/** Whole-row link, 73px tall, hover fill. */
export function ListRow({ href, cols, label, children }: { href: string; cols: string; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} role="row" aria-label={label} className={cn('group grid min-h-[73px] items-center gap-4 border-b border-border px-4 py-3 text-body-sm transition-colors last:border-b-0 hover:bg-surface-raised', cols)}>
      {children}
      <ChevronRight className="size-4 justify-self-end text-fg-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** Two-line name cell: primary line + muted secondary line. */
export function NameCell({ name, sub, logo }: { name: string; sub: string; logo?: string | null }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} src={logo} />
      <div className="min-w-0"><p className="truncate text-body font-medium">{name}</p><p className="truncate text-label text-fg-muted">{sub}</p></div>
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = 'flex h-9 min-w-8 items-center justify-center rounded-[4px] px-2 text-label font-medium transition-colors disabled:text-fg-disabled';
  return (
    <div className="grid items-center gap-3 border-t border-border px-4 py-4 sm:grid-cols-[1fr_auto_1fr]">
      <p className="text-label text-fg-muted">{from}–{to} of {total}</p>
      <div className="flex items-center gap-2" role="navigation" aria-label="Pagination">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span className="text-label text-fg-secondary">Page {page} of {pages}</span>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
      <span />
    </div>
  );
}
