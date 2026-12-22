'use client';
import { Toaster as Sonner } from 'sonner';

/** Toasts are supplementary; transaction state is always also shown inline (never animation/toast only). */
export const Toaster = () => (
  <Sonner
    theme="dark"
    position="bottom-right"
    toastOptions={{
      classNames: {
        toast: '!bg-surface-raised !border !border-border !text-fg !rounded-lg !shadow-overlay',
        description: '!text-fg-tertiary',
      },
    }}
  />
);
export { toast } from 'sonner';
