'use client';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useId, useState } from 'react';
import { cn } from '@/lib/utils';

/** Ondo-style content card: 8px radius (--radius-card), hairline, 24px padding, 16px gap. Pass to <Card className>. */
export const DETAIL_CARD = 'rounded-card p-6 gap-4';
/** Card heading: 24px / 500, slightly tight. Pass to <CardTitle className>. */
export const DETAIL_TITLE = 'text-[24px] font-medium leading-[1.05] tracking-[-0.01em]';

export function DetailCard({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-card bg-surface-card p-6 ring-1 ring-inset ring-border', className)}>
      {title && <h2 className={DETAIL_TITLE}>{title}</h2>}
      {children}
    </section>
  );
}

/** Label/value rows with 1px dividers (40px rows). */
export function KeyValueRows({ rows, className }: { rows: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={className}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex min-h-10 items-center justify-between gap-4 border-b border-border py-2.5 text-[15px] font-medium last:border-b-0">
          <dt className="text-fg-muted">{k}</dt><dd className="num text-right">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Accessible accordion: native buttons, aria-expanded/controls, height animation (.3s). */
export function Accordion({ items, variant = 'rows' }: { items: { q: string; a: React.ReactNode }[]; variant?: 'rows' | 'box' }) {
  const [open, setOpen] = useState<number | null>(null);
  const base = useId();
  return (
    <div className={cn(variant === 'box' && 'overflow-hidden rounded-[10px] ring-1 ring-inset ring-border')}>
      {items.map((it, i) => {
        const isOpen = open === i;
        const id = `${base}-${i}`;
        return (
          <div key={it.q} className={cn('border-b border-border last:border-b-0')}>
            <button type="button" aria-expanded={isOpen} aria-controls={id} onClick={() => setOpen(isOpen ? null : i)}
              className={cn('flex w-full items-center justify-between gap-4 text-left font-medium', variant === 'box' ? 'min-h-[57px] bg-surface-raised px-6 py-4 text-[16px]' : 'min-h-12 py-3 text-[16px]')}>
              {it.q}<ChevronDown className={cn('size-5 shrink-0 text-fg-muted transition-transform duration-200', isOpen && 'rotate-180')} aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div id={id} role="region" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }} className="overflow-hidden">
                  <div className={cn('text-body-sm text-fg-tertiary', variant === 'box' ? 'px-6 py-4' : 'pb-4')}>{it.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
