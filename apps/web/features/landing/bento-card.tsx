'use client';
import { cn } from '@/lib/utils';

/** Bento card shell: hairline ring, 8px radius, and a pointer-tracked glow (see .bento-card in globals.css). */
export function BentoCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <article
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
      className={cn('bento-card group relative overflow-hidden rounded-card bg-surface-card ring-1 ring-inset ring-border', className)}>
      {children}
    </article>
  );
}
