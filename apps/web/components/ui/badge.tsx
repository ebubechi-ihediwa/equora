import { cva, type VariantProps } from 'class-variance-authority';
import { AlertTriangle, CheckCircle2, CircleDashed, Clock, Info, PauseCircle, XCircle, type LucideIcon } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-micro font-medium', {
  variants: {
    tone: {
      neutral: 'border-border bg-surface-raised text-fg-secondary',
      brand: 'border-brand/30 bg-brand-tile text-brand',
      success: 'border-success/30 bg-success/10 text-success',
      warning: 'border-warning/30 bg-warning/10 text-warning',
      danger: 'border-danger/40 bg-danger/10 text-danger-fg',
      info: 'border-info/30 bg-info/10 text-info-fg',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

type Tone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;
export const Badge = ({ className, tone, ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) => (
  <span className={cn(badgeVariants({ tone }), className)} {...p} />
);

/** Status badges never rely on colour alone: each carries an icon and a descriptive label (§8.4). */
const STATUS: Record<string, { label: string; tone: Tone; icon: LucideIcon }> = {
  // offering / company
  DRAFT: { label: 'Draft', tone: 'neutral', icon: CircleDashed },
  PENDING_REVIEW: { label: 'Pending approval', tone: 'warning', icon: Clock },
  APPROVED: { label: 'Approved', tone: 'success', icon: CheckCircle2 },
  OPEN: { label: 'Funding open', tone: 'success', icon: CheckCircle2 },
  FULLY_SUBSCRIBED: { label: 'Fully subscribed', tone: 'brand', icon: CheckCircle2 },
  PAUSED: { label: 'Funding paused', tone: 'warning', icon: PauseCircle },
  CLOSED: { label: 'Funding closed', tone: 'neutral', icon: XCircle },
  REJECTED: { label: 'Rejected', tone: 'danger', icon: XCircle },
  SUSPENDED: { label: 'Suspended', tone: 'danger', icon: PauseCircle },
  // blockchain transactions
  PREPARED: { label: 'Prepared', tone: 'neutral', icon: CircleDashed },
  AWAITING_SIGNATURE: { label: 'Awaiting signature', tone: 'warning', icon: Clock },
  SUBMITTED: { label: 'Pending confirmation', tone: 'warning', icon: Clock },
  CONFIRMED: { label: 'Confirmed', tone: 'success', icon: CheckCircle2 },
  FAILED: { label: 'Failed', tone: 'danger', icon: XCircle },
  EXPIRED: { label: 'Expired', tone: 'neutral', icon: Clock },
  CANCELLED: { label: 'Cancelled', tone: 'neutral', icon: XCircle },
  // orders / trades — a MATCHED trade is deliberately NOT styled as complete
  PARTIALLY_FILLED: { label: 'Partially filled', tone: 'info', icon: Info },
  FILLED: { label: 'Filled', tone: 'success', icon: CheckCircle2 },
  MATCHED: { label: 'Matched — awaiting settlement', tone: 'warning', icon: AlertTriangle },
  SETTLEMENT_PENDING: { label: 'Settlement pending', tone: 'warning', icon: Clock },
  SETTLED: { label: 'Settled on-chain', tone: 'success', icon: CheckCircle2 },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? { label: status.replaceAll('_', ' ').toLowerCase(), tone: 'neutral' as Tone, icon: Info };
  const Icon = s.icon;
  return (
    <Badge tone={s.tone} className={className}>
      <Icon className="size-3.5" aria-hidden />
      {s.label}
    </Badge>
  );
}
