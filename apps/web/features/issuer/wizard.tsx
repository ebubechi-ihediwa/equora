'use client';
import { ArrowLeft, ArrowRight, Check, HelpCircle, Lightbulb } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface WizardStep { id: string; title: string; summary: string; /** Why we ask and what good looks like. */ coach: string[] }

/** Native select styled like Input: reliable on mobile and trivially accessible. */
export function NativeSelect({ className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn('h-10 w-full rounded-md border border-border bg-surface-deep px-3 text-body-sm text-fg transition-colors hover:border-fg-disabled focus-visible:border-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand', className)} {...p} />;
}

/** Walkthrough for first-time wizard users (driver.js, loaded on demand). Remembers it was seen per wizard. */
export function useWizardTour(key: string, autoStart: boolean) {
  const start = useCallback(async () => {
    const [{ driver }] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')]);
    const steps = [
      { element: '[data-tour="wiz-steps"]', title: 'Your route', description: 'Each step has one job. Finished steps get a tick and you can jump back to any of them.', side: 'bottom' as const },
      { element: '[data-tour="wiz-form"]', title: 'Fill in the step', description: 'Required fields are marked. We check each step before moving on, so mistakes are caught early.', side: 'top' as const },
      { element: '[data-tour="wiz-coach"]', title: 'Tips as you go', description: 'This panel explains why we ask and what good answers look like. It changes with every step.', side: 'left' as const },
      { element: '[data-tour="wiz-preview"]', title: 'Live preview', description: 'See roughly how investors will see this while you type.', side: 'left' as const },
      { element: '[data-tour="wiz-nav"]', title: 'Save any time', description: 'Your progress is saved as a draft when you leave a step. Nothing is public until an admin approves it.', side: 'top' as const },
    ].filter((s) => { const el = document.querySelector<HTMLElement>(s.element); return !!el && el.offsetParent !== null; }).map((s) => ({ element: s.element, popover: { title: s.title, description: s.description, side: s.side, align: 'start' as const } }));
    if (!steps.length) return;
    driver({
      showProgress: true, progressText: '{{current}} of {{total}}', nextBtnText: 'Next', prevBtnText: 'Back', doneBtnText: 'Got it',
      allowClose: true, overlayOpacity: 0.7, stagePadding: 6, stageRadius: 8, popoverClass: 'equora-tour', steps,
      onDestroyed: () => { try { localStorage.setItem(`equora.tour.${key}.v1`, '1'); } catch { /* storage blocked */ } },
    }).drive();
  }, [key]);

  useEffect(() => {
    if (!autoStart) return;
    let seen = true;
    try { seen = localStorage.getItem(`equora.tour.${key}.v1`) === '1'; } catch { seen = true; }
    if (seen) return;
    const t = setTimeout(() => void start(), 700);
    return () => clearTimeout(t);
  }, [autoStart, key, start]);
  return start;
}

export function Stepper({ steps, index, reached, onGo }: { steps: WizardStep[]; index: number; reached: number; onGo: (i: number) => void }) {
  return (
    <ol data-tour="wiz-steps" className="flex flex-wrap gap-2" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < index || i < reached && i !== index; const active = i === index; const locked = i > reached;
        return (
          <li key={s.id}>
            <button type="button" disabled={locked} onClick={() => onGo(i)} aria-current={active ? 'step' : undefined}
              className={cn('flex items-center gap-2 rounded-pill border px-3 py-1.5 text-label transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                active ? 'border-brand bg-brand/10 text-fg' : done ? 'border-border text-fg-secondary hover:border-fg-disabled' : 'border-border text-fg-muted')}>
              <span className={cn('grid size-5 place-items-center rounded-full text-[11px] font-semibold', done ? 'bg-brand text-on-brand' : active ? 'border border-brand' : 'border border-border')}>
                {done ? <Check className="size-3" aria-hidden /> : i + 1}
              </span>
              {s.title}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function CoachPanel({ step, index, total }: { step: WizardStep; index: number; total: number }) {
  return (
    <Card data-tour="wiz-coach" className="gap-3 border-brand/30 bg-brand/5">
      <div className="flex items-center gap-2 text-label font-medium text-brand"><Lightbulb className="size-4" aria-hidden /> Step {index + 1} of {total}: {step.title}</div>
      <p className="text-body-sm text-fg-secondary">{step.summary}</p>
      <ul className="list-disc space-y-1.5 pl-4 text-body-sm text-fg-tertiary">{step.coach.map((c) => <li key={c}>{c}</li>)}</ul>
    </Card>
  );
}

export function WizardNav({ index, last, busy, canBack, onBack, onNext, nextLabel, extra, onTour }: {
  index: number; last: boolean; busy?: boolean; canBack: boolean; onBack: () => void; onNext: () => void; nextLabel?: string; extra?: React.ReactNode; onTour: () => void;
}) {
  return (
    <div data-tour="wiz-nav" className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <Button type="button" variant="secondary" onClick={onBack} disabled={!canBack || busy}><ArrowLeft aria-hidden /> Back</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onTour}><HelpCircle aria-hidden /> Show me around</Button>
      </div>
      <div className="flex items-center gap-2">{extra}
        <Button type="button" onClick={onNext} loading={busy}>{nextLabel ?? (last ? 'Finish' : 'Continue')}{!last && <ArrowRight aria-hidden />}</Button>
      </div>
      <span className="sr-only">Step {index + 1}</span>
    </div>
  );
}
