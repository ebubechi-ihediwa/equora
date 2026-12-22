import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** A financial value always sits beside its label; numerals are tabular. */
export function Stat({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: string; className?: string }) {
  return (
    <Card className={cn('gap-1', className)}>
      <span className="text-label text-fg-muted">{label}</span>
      <span className="num text-heading-s font-semibold">{value}</span>
      {hint && <span className="text-label text-fg-tertiary">{hint}</span>}
    </Card>
  );
}
