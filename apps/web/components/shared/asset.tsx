'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { cn } from '@/lib/utils';

/** Company logo tile (initials when there is no logo). `round` is for circular token logos: no tile behind them. */
export function LogoTile({ name, src, size = 'md', round }: { name: string; src?: string | null; size?: 'sm' | 'md'; round?: boolean }) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden font-semibold', round && src ? 'rounded-pill' : 'rounded-card', src && round ? 'bg-transparent ring-1 ring-inset ring-border' : 'bg-brand-tile text-brand', size === 'md' ? 'size-12 text-body' : 'size-10 text-label')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" /> : initials}
    </span>
  );
}

export const PANEL = 'rounded-card bg-surface-card p-5 ring-1 ring-inset ring-border';

export function Panel({ title, action, className, children }: { title: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={cn(PANEL, className)}>
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-body font-medium">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

/** Row inside a panel: logo, name + sub on the left, value + sub on the right. */
export function AssetRow({ logo, name, sub, value, valueSub, trailing }: { logo: React.ReactNode; name: string; sub: React.ReactNode; value?: React.ReactNode; valueSub?: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-3">
      {logo}
      <div className="min-w-0 flex-1"><p className="truncate text-body font-medium">{name}</p><p className="num truncate text-label text-fg-muted">{sub}</p></div>
      {value !== undefined && <div className="text-right"><p className="num text-body font-medium">{value}</p>{valueSub && <p className="num text-label text-fg-muted">{valueSub}</p>}</div>}
      {trailing}
    </div>
  );
}

/** Horizontal scroll-snap strip with previous/next arrows. */
export function Carousel({ title, children }: { title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const scroll = (dir: -1 | 1) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const arrow = 'flex size-8 items-center justify-center rounded-pill text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg';
  return (
    <section aria-label={title} className={PANEL}>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-body font-medium">{title}</h2>
        <div className="flex gap-1"><button type="button" aria-label="Scroll left" className={arrow} onClick={() => scroll(-1)}><ChevronLeft className="size-4" /></button><button type="button" aria-label="Scroll right" className={arrow} onClick={() => scroll(1)}><ChevronRight className="size-4" /></button></div>
      </div>
      <ul ref={ref} className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">{children}</ul>
    </section>
  );
}

/** Card for a carousel: logo, name, one-line facts, two buttons. */
export function AssetCard({ logo, name, facts, actions, highlight }: { logo: React.ReactNode; name: string; facts: React.ReactNode; actions: React.ReactNode; highlight?: boolean }) {
  return (
    <li className={cn('w-[17.5rem] shrink-0 snap-start rounded-card p-4 ring-1 ring-inset ring-border sm:w-[19rem]', highlight ? 'bg-brand-tile/40' : 'bg-surface-deep')}>
      <div className="flex items-center gap-3">{logo}<div className="min-w-0"><p className="truncate text-body font-medium">{name}</p><p className="num truncate text-label text-fg-muted">{facts}</p></div></div>
      <div className="mt-4 grid grid-cols-2 gap-2">{actions}</div>
    </li>
  );
}
