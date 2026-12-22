'use client';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import * as React from 'react';
import { cn } from '@/lib/utils';

export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;
export const DropdownMenuContent = React.forwardRef<React.ElementRef<typeof DropdownPrimitive.Content>, React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Content>>(
  ({ className, sideOffset = 8, ...p }, ref) => (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content ref={ref} sideOffset={sideOffset} className={cn('z-50 min-w-48 rounded-lg border border-border bg-surface-raised p-1 shadow-overlay', className)} {...p} />
    </DropdownPrimitive.Portal>
  ),
);
DropdownMenuContent.displayName = 'DropdownMenuContent';
export const DropdownMenuItem = React.forwardRef<React.ElementRef<typeof DropdownPrimitive.Item>, React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Item>>(
  ({ className, ...p }, ref) => <DropdownPrimitive.Item ref={ref} className={cn('flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-body-sm text-fg-secondary outline-none data-[highlighted]:bg-surface-card data-[highlighted]:text-fg [&_svg]:size-4', className)} {...p} />,
);
DropdownMenuItem.displayName = 'DropdownMenuItem';
export const DropdownMenuLabel = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Label>) => <DropdownPrimitive.Label className={cn('px-3 py-2 text-label text-fg-muted', className)} {...p} />;
export const DropdownMenuSeparator = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Separator>) => <DropdownPrimitive.Separator className={cn('my-1 h-px bg-border', className)} {...p} />;
