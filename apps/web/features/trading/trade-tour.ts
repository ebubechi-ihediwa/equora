const SEEN_KEY = 'equora.tour.trade.v1';

const STEPS = [
  { element: '[data-tour="order-price"]', title: 'Price filled in', description: 'We copied the price from the row you clicked. This is a limit order: it will only trade at this price or better, and a match runs at the seller’s price.', side: 'left' },
  { element: '[data-tour="order-qty"]', title: 'Quantity', description: 'The most the seller is offering at this price. You can lower it to buy fewer; ask for more and the rest waits on the book as your own buy order.', side: 'left' },
  { element: '[data-tour="order-total"]', title: 'What it can cost', description: 'This amount of DUSD is set aside from your wallet while the order is open. Nothing leaves your wallet until settlement.', side: 'left' },
  { element: '[data-tour="order-submit"]', title: 'Review, then confirm', description: 'Press Review order to check the details, then Confirm. If your price meets the seller’s, you are matched straight away.', side: 'top' },
  { element: '[data-tour="order-executions"]', title: 'A match is not a trade yet', description: 'After a match, an execution appears here. You and the seller each approve your part with your own wallet, and only then do the tokens and DUSD move on Stellar.', side: 'top' },
] as const;

export function tradeTourSeen(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return true; }
}

/** Walks a first-time trader through the order form (driver.js, loaded on demand). Steps not on screen are skipped. */
export async function startTradeTour(): Promise<void> {
  const [{ driver }] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')]);
  const visible = (sel: string) => { const el = document.querySelector<HTMLElement>(sel); return !!el && el.offsetParent !== null; };
  const steps = STEPS.filter((s) => visible(s.element)).map((s) => ({ element: s.element, popover: { title: s.title, description: s.description, side: s.side, align: 'start' as const } }));
  if (!steps.length) return;
  driver({
    showProgress: true, progressText: '{{current}} of {{total}}', nextBtnText: 'Next', prevBtnText: 'Back', doneBtnText: 'Got it',
    allowClose: true, overlayOpacity: 0.7, stagePadding: 6, stageRadius: 8, popoverClass: 'equora-tour', steps,
    onDestroyed: () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* storage blocked: tour may show again */ } },
  }).drive();
}
