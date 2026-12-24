/**
 * First-trade guide. Unlike a slideshow it follows what the person does: each step highlights the part of the page they need next
 * and moves on by itself when they press the real button (Review order, Confirm, ...). The order form owns the current step.
 */
export type GuideStep = 'review' | 'confirm' | 'sign' | 'waiting' | 'done' | 'failed' | 'resting';

/** Steps that move on by themselves when the trade changes state. */
export const FOLLOWS_TRADE: GuideStep[] = ['sign', 'waiting'];

const DONE_KEY = 'equora.guide.trade.v2';
const SKIP_KEY = 'equora.guide.trade.skipped';

interface Copy { n: number; total?: number; element: string; fallback?: string; title: string; description: string; side: 'left' | 'top' | 'bottom'; finish?: string }

const COPY: Record<GuideStep, Copy> = {
  review: {
    n: 1, element: '#order-form', side: 'left', title: 'Check your order',
    description: 'We filled in the <strong>price</strong> and <strong>quantity</strong> from the order you clicked. Lower the quantity if you want less. Then press <strong>Review order</strong> to continue.',
  },
  confirm: {
    n: 2, element: '[data-tour="order-review"]', side: 'left', title: 'Confirm your order',
    description: 'This is a <strong>limit order</strong>: you will never pay more than this price per token. Placing it does <strong>not</strong> ask your wallet to sign. Press <strong>Confirm</strong> to place it.',
  },
  sign: {
    n: 3, element: '[data-tour="trade-sign"]', fallback: '[data-tour="order-executions"]', side: 'top', title: 'You are matched. Now sign',
    description: 'A match is not a finished trade yet. Press <strong>Start settlement &amp; sign</strong> (or <strong>Sign settlement</strong>). Your wallet asks you to approve only <strong>your side</strong>. This step moves on when you have signed.',
  },
  waiting: {
    n: 4, element: '[data-tour="order-executions"]', side: 'top', title: 'Waiting for the other party',
    description: 'You have signed. The other party now signs their side in their own wallet, then Stellar confirms the swap. You can leave this page: we will send you a notification when it is done.',
  },
  done: {
    n: 5, element: '[data-tour="order-executions"]', side: 'top', title: 'Trade complete',
    description: 'Both sides signed and Stellar confirmed it. The tokens and DUSD have moved. Check <strong>Portfolio</strong> to see your new balance.',
    finish: 'Done',
  },
  failed: {
    n: 5, element: '[data-tour="order-executions"]', side: 'top', title: 'Settlement did not complete',
    description: 'No assets moved. Your order is back on the book if it is still valid, so you can try again from the order book.',
    finish: 'Got it',
  },
  resting: {
    n: 3, total: 3, element: '[data-tour="order-orders"]', side: 'top', title: 'Your order is on the book',
    description: 'Nobody is selling at your price right now, so your order waits here. If a seller matches it you will see an execution to sign. You can cancel it any time before then.',
    finish: 'Got it',
  },
};

const TOTAL = 5;

export function guideCompleted(): boolean {
  try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return true; }
}
/** Auto-start only until someone has finished the guide once or closed it during this visit. */
export function guideShouldAutoStart(): boolean {
  try { return localStorage.getItem(DONE_KEY) !== '1' && sessionStorage.getItem(SKIP_KEY) !== '1'; } catch { return false; }
}
export function guideClearSkip(): void { try { sessionStorage.removeItem(SKIP_KEY); } catch { /* storage blocked */ } }

/** Highlights one step and returns a function that removes it. `onSkip` runs only when the person closes the guide. */
export async function showGuideStep(step: GuideStep, onSkip: () => void, tradeId?: string | null): Promise<() => void> {
  const [{ driver }] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')]);
  const c = COPY[step];
  const primary = tradeId ? c.element.replace(']', `][data-trade="${tradeId}"]`) : c.element;
  const el = document.querySelector<HTMLElement>(primary) ?? document.querySelector<HTMLElement>(c.fallback ?? c.element) ?? document.querySelector<HTMLElement>(c.element);
  if (!el) return () => undefined;
  let programmatic = false;
  const d = driver({
    allowClose: true, overlayOpacity: 0.65, stagePadding: 8, stageRadius: 10, popoverClass: 'equora-tour',
    overlayClickBehavior: () => undefined, // the page stays usable; only the highlighted area is clickable
    showProgress: false,
    onDestroyed: () => {
      if (programmatic) return;
      try { sessionStorage.setItem(SKIP_KEY, '1'); } catch { /* storage blocked */ }
      onSkip();
    },
  });
  d.highlight({
    element: el,
    popover: {
      title: `Step ${c.n}${c.total ? ` of ${c.total}` : ` of ${TOTAL}`} · ${c.title}`, description: c.description, side: c.side, align: 'start',
      showButtons: c.finish ? ['next', 'close'] : ['close'], doneBtnText: c.finish, nextBtnText: c.finish,
      onNextClick: () => {
        try { localStorage.setItem(DONE_KEY, '1'); } catch { /* storage blocked */ }
        programmatic = true; d.destroy(); onSkip();
      },
    },
  });
  return () => { programmatic = true; d.destroy(); };
}
