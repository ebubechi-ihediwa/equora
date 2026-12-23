import * as React from 'react';
import { cn } from '@/lib/utils';

/** 8px radius (--radius-card, same as the landing page), 20px padding, 1px border, no shadow (Design Language §7.2). */
export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex flex-col gap-4 rounded-card border border-border bg-surface-card p-5', className)} {...props} />
));
Card.displayName = 'Card';

export const CardHeader = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn('flex items-start justify-between gap-4', className)} {...p} />;
export const CardTitle = ({ className, ...p }: React.HTMLAttributes<HTMLHeadingElement>) => <h3 className={cn('text-body font-semibold text-fg', className)} {...p} />;
export const CardDescription = ({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) => <p className={cn('text-body-sm text-fg-tertiary', className)} {...p} />;
