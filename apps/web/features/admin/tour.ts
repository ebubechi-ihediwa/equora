'use client';
import { useCallback, useEffect } from 'react';

export interface TourStep { element: string; title: string; description: string; side?: 'top' | 'bottom' | 'left' | 'right' }

/** driver.js walkthrough (loaded on demand). Steps whose target is hidden are skipped; auto-starts once per key. */
export function useAdminTour(key: string, steps: TourStep[], autoStart: boolean) {
  const start = useCallback(async () => {
    const [{ driver }] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')]);
    const vis = (sel: string) => { const el = document.querySelector<HTMLElement>(sel); return !!el && el.offsetParent !== null; };
    const list = steps.filter((s) => vis(s.element)).map((s) => ({ element: s.element, popover: { title: s.title, description: s.description, side: s.side ?? 'bottom', align: 'start' as const } }));
    if (!list.length) return;
    driver({
      showProgress: true, progressText: '{{current}} of {{total}}', nextBtnText: 'Next', prevBtnText: 'Back', doneBtnText: 'Got it', allowClose: true, overlayOpacity: 0.7, stagePadding: 6, stageRadius: 8, popoverClass: 'equora-tour', steps: list,
      onDestroyed: () => { try { localStorage.setItem(`equora.tour.${key}.v1`, '1'); } catch { /* storage blocked */ } },
    }).drive();
  }, [key, steps]);
  useEffect(() => {
    if (!autoStart) return;
    let seen = true; try { seen = localStorage.getItem(`equora.tour.${key}.v1`) === '1'; } catch { seen = true; }
    if (seen) return;
    const t = setTimeout(() => void start(), 900); return () => clearTimeout(t);
  }, [autoStart, key, start]);
  return start;
}
