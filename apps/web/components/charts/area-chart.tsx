'use client';
import { LineChart } from 'lucide-react';
import { Area, AreaChart as RAreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EmptyState } from '@/components/shared/states';

/**
 * Tremor-style area chart. @tremor/react 3.x supports only React 18 + Tailwind 3, so Equora uses Tremor's current
 * approach (Recharts primitives, copied into the repo and styled with our tokens). See docs/DECISIONS.md.
 * Colours come from CSS variables — never raw hex. Always rendered with an axis label and an empty state.
 */
export interface SeriesPoint { label: string; value: number }

export function AreaChart({ data, unit, ariaLabel, emptyTitle = 'Not enough data yet', emptyDescription }: { data: SeriesPoint[]; unit: string; ariaLabel: string; emptyTitle?: string; emptyDescription?: string }) {
  if (data.length < 2) return <EmptyState icon={LineChart} title={emptyTitle} description={emptyDescription ?? 'A chart appears once there are at least two data points. Equora never fabricates history.'} />;
  return (
    <figure aria-label={ariaLabel} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RAreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="eq-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" stroke="var(--color-fg-muted)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
          <YAxis stroke="var(--color-fg-muted)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={48} unit={` ${unit}`.trimEnd()} />
          <Tooltip contentStyle={{ background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-fg)' }} cursor={{ stroke: 'var(--color-border)' }} />
          <Area type="monotone" dataKey="value" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#eq-area)" isAnimationActive={false} />
        </RAreaChart>
      </ResponsiveContainer>
    </figure>
  );
}
