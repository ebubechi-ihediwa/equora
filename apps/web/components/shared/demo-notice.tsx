import { FlaskConical } from 'lucide-react';
import { DEMO_DISCLOSURE } from '@equora/shared';
import { cn } from '@/lib/utils';

/** Place next to any action involving assets (Design Language §13). Never hide behind effects. */
export function DemoNotice({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div role="note" className={cn('flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-label text-fg-secondary', className)}>
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <p>{compact ? 'Demo only — Stellar Testnet assets with no real-world value or legal ownership.' : DEMO_DISCLOSURE}</p>
    </div>
  );
}
