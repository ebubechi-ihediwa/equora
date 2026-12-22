import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, invalid, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    aria-invalid={invalid || undefined}
    className={cn(
      'h-10 w-full rounded-md border border-border bg-surface-deep px-3 text-body-sm text-fg placeholder:text-fg-muted',
      'transition-colors hover:border-fg-disabled focus-visible:border-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand',
      'disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

/** Financial inputs must show their unit (Design Language §8.2). */
export const UnitInput = React.forwardRef<HTMLInputElement, InputProps & { unit: string }>(({ unit, className, ...props }, ref) => (
  <div className="relative">
    <Input ref={ref} inputMode="decimal" className={cn('num pr-16 text-right', className)} {...props} />
    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-label text-fg-muted">{unit}</span>
  </div>
));
UnitInput.displayName = 'UnitInput';
