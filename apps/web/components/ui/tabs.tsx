'use client';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as React from 'react';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;
export const TabsList = React.forwardRef<React.ElementRef<typeof TabsPrimitive.List>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(
  ({ className, ...p }, ref) => <TabsPrimitive.List ref={ref} className={cn('inline-flex h-10 max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border bg-surface-deep p-1', className)} {...p} />,
);
TabsList.displayName = 'TabsList';
/** `tone` lets Buy/Sell tabs differentiate without relying on colour alone (the label always says Buy/Sell). */
export const TabsTrigger = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Trigger>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(
  ({ className, ...p }, ref) => (
    <TabsPrimitive.Trigger ref={ref} className={cn('inline-flex h-8 flex-1 shrink-0 items-center justify-center whitespace-nowrap rounded-sm px-5 text-body-sm font-medium text-fg-tertiary transition-colors hover:text-fg disabled:opacity-50 data-[state=active]:bg-surface-raised data-[state=active]:text-fg', className)} {...p} />
  ),
);
TabsTrigger.displayName = 'TabsTrigger';
export const TabsContent = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Content>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(
  ({ className, ...p }, ref) => <TabsPrimitive.Content ref={ref} className={cn('mt-4 focus-visible:outline-none', className)} {...p} />,
);
TabsContent.displayName = 'TabsContent';
