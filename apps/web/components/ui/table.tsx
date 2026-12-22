import * as React from 'react';
import { cn } from '@/lib/utils';

/** Horizontal overflow instead of clipping on narrow screens (§8.5). Numeric cells: `<Td numeric>`. */
export const Table = ({ className, ...p }: React.TableHTMLAttributes<HTMLTableElement>) => (
  <div className="w-full overflow-x-auto rounded-lg border border-border">
    <table className={cn('w-full min-w-max border-collapse text-body-sm', className)} {...p} />
  </div>
);
export const THead = (p: React.HTMLAttributes<HTMLTableSectionElement>) => <thead className="bg-surface-deep" {...p} />;
export const TBody = (p: React.HTMLAttributes<HTMLTableSectionElement>) => <tbody className="divide-y divide-border bg-surface-card" {...p} />;
export const Tr = ({ className, ...p }: React.HTMLAttributes<HTMLTableRowElement>) => <tr className={cn('h-12 transition-colors hover:bg-surface-raised/60', className)} {...p} />;
export const Th = ({ className, numeric, ...p }: React.ThHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) => (
  <th scope="col" className={cn('h-10 px-4 text-label font-medium text-fg-muted', numeric ? 'text-right' : 'text-left', className)} {...p} />
);
export const Td = ({ className, numeric, ...p }: React.TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) => (
  <td className={cn('px-4 text-fg', numeric && 'num text-right', className)} {...p} />
);
