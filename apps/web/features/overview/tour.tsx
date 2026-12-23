'use client';
import { HelpCircle } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';

const SEEN_KEY = 'equora.tour.overview.v1';

const STEPS = [
  { element: '[data-tour="balance"]', title: 'Your balance', description: 'Your total at a glance: demo dollars (DUSD) in your wallet plus your shares, valued at their offering price. Balances are read from the Stellar ledger.', side: 'bottom' },
  { element: '[data-tour="checklist"]', title: 'Get set up', description: 'Five quick steps take you from a new account to your first share. The next step is always highlighted, and each one does the action for you.', side: 'top' },
  { element: 'aside a[href="/discover"]', title: 'Discover', description: 'Browse open equity offerings and the companies behind them, then subscribe with one wallet signature.', side: 'right' },
  { element: 'aside a[href="/markets"]', title: 'Markets', description: 'Trade shares you hold with limit orders. A match only becomes a trade once both wallets sign and the ledger confirms it.', side: 'right' },
  { element: '[data-tour="wallet"]', title: 'Your wallet', description: 'Connect a Stellar wallet here. Equora never holds your keys: your wallet signs every transaction.', side: 'bottom' },
] as const;

/** Starts the product tour (driver.js, loaded on demand). Steps whose target is not on screen are skipped. */
export function useOverviewTour(autoStart: boolean) {
  const start = useCallback(async () => {
    const [{ driver }] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')]);
    const visible = (sel: string) => { const el = document.querySelector<HTMLElement>(sel); return !!el && el.offsetParent !== null; };
    const steps = STEPS.filter((s) => visible(s.element)).map((s) => ({ element: s.element, popover: { title: s.title, description: s.description, side: s.side, align: 'start' as const } }));
    if (!steps.length) return;
    const d = driver({
      showProgress: true, progressText: '{{current}} of {{total}}', nextBtnText: 'Next', prevBtnText: 'Back', doneBtnText: 'Done',
      allowClose: true, overlayOpacity: 0.7, stagePadding: 6, stageRadius: 8, popoverClass: 'equora-tour', steps,
      onDestroyed: () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* storage blocked: tour may show again */ } },
    });
    d.drive();
  }, []);

  useEffect(() => {
    if (!autoStart) return;
    let seen = true;
    try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch { seen = true; }
    if (seen) return;
    const t = setTimeout(() => void start(), 900);
    return () => clearTimeout(t);
  }, [autoStart, start]);

  return start;
}

export function TourButton({ onStart }: { onStart: () => void }) {
  return <Button variant="secondary" size="sm" onClick={onStart}><HelpCircle aria-hidden /> Take a tour</Button>;
}
