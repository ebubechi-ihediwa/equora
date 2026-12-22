'use client';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import * as React from 'react';
import { cn } from '@/lib/utils';

export const Avatar = React.forwardRef<React.ElementRef<typeof AvatarPrimitive.Root>, React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>>(
  ({ className, ...p }, ref) => <AvatarPrimitive.Root ref={ref} className={cn('relative flex size-9 shrink-0 overflow-hidden rounded-pill border border-border', className)} {...p} />,
);
Avatar.displayName = 'Avatar';
export const AvatarImage = AvatarPrimitive.Image;
export const AvatarFallback = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>) => (
  <AvatarPrimitive.Fallback className={cn('flex size-full items-center justify-center bg-brand-tile text-label font-semibold text-brand', className)} {...p} />
);
