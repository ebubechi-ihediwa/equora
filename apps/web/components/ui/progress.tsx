'use client';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import * as React from 'react';
import { cn } from '@/lib/utils';

export const Progress = React.forwardRef<React.ElementRef<typeof ProgressPrimitive.Root>, React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & { label?: string }>(
  ({ className, value, label, ...props }, ref) => (
    <ProgressPrimitive.Root ref={ref} value={value} aria-label={label} className={cn('relative h-2 w-full overflow-hidden rounded-pill bg-surface-raised', className)} {...props}>
      <ProgressPrimitive.Indicator className="h-full rounded-pill bg-brand transition-[width] duration-500" style={{ width: `${(value ?? 0) > 0 ? Math.min(100, Math.max(1.5, value ?? 0)) : 0}%` }} />
    </ProgressPrimitive.Root>
  ),
);
Progress.displayName = 'Progress';
