'use client';
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from 'motion/react';
import { ArrowUpRight, Menu, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Wordmark } from '@/components/shared/logo';
import { WalletButton } from '@/features/wallet/components/wallet-button';
import { homeForRoles } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { NAV_MENUS, type NavItem } from './nav-data';

const EASE = [0.22, 1, 0.36, 1] as const;

function ItemLink({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const inner = (
    <>
      <span className="flex items-center gap-1 text-body-sm font-medium text-fg">{item.label}{item.external && <ArrowUpRight className="size-3.5 text-fg-muted" aria-hidden />}</span>
      <span className="text-label text-fg-muted">{item.hint}</span>
    </>
  );
  const cls = 'flex flex-col gap-0.5 rounded-md px-3 py-2.5 transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised';
  return item.external
    ? <a href={item.href} target="_blank" rel="noreferrer" className={cls} onClick={onNavigate}>{inner}</a>
    : <Link href={item.href} className={cls} onClick={onNavigate}>{inner}</Link>;
}

export function PublicHeader() {
  const { status, user } = useAppSelector((s) => s.auth);
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const barRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  // Close menus when the route changes (reset during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(null); setSheet(false); }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); setSheet(false); } };
    const onDown = (e: MouseEvent) => { if (barRef.current && !barRef.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener('keydown', onKey); document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, []);

  const hold = (label: string) => { clearTimeout(closeTimer.current); setOpen(label); };
  const release = () => { clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => setOpen(null), 140); };
  const close = () => { setOpen(null); setSheet(false); };
  const glass = scrolled || sheet;
  const authed = status === 'authenticated' && user;

  return (
    <MotionConfig reducedMotion="user">
      <motion.header ref={barRef} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}
        className={cn('fixed inset-x-0 top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-200', glass ? 'border-b border-border bg-canvas/70 backdrop-blur-xl backdrop-saturate-150' : 'border-b border-transparent bg-transparent')}>
        <div className="mx-auto grid h-16 max-w-[84rem] grid-cols-[auto_1fr] items-center gap-4 px-[clamp(20px,3vw,40px)] md:h-[72px] md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" aria-label="Equora home" className="shrink-0 justify-self-start rounded-sm"><Wordmark /></Link>

          <nav aria-label="Primary" className="hidden items-center justify-center gap-1 md:flex lg:gap-3">
            {NAV_MENUS.map((m) => (
              <div key={m.label} className="relative" onMouseEnter={() => hold(m.label)} onMouseLeave={release}>
                <button type="button" aria-expanded={open === m.label} aria-haspopup="true" onClick={() => setOpen(open === m.label ? null : m.label)} onFocus={() => hold(m.label)}
                  className={cn('flex items-center gap-2 rounded-sm px-3 py-2 text-[15px] font-medium transition-colors lg:px-4', open === m.label ? 'text-fg' : 'text-fg-secondary hover:text-fg')}>
                  {m.label}<motion.span animate={{ rotate: open === m.label ? 45 : 0 }} transition={{ duration: 0.2 }}><Plus className="size-3.5 text-fg-muted" aria-hidden /></motion.span>
                </button>
                <AnimatePresence>
                  {open === m.label && (
                    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.18, ease: EASE }}
                      className="absolute left-0 top-full z-50 mt-2 w-72 origin-top-left rounded-lg bg-surface-card p-1.5 shadow-overlay ring-1 ring-inset ring-border">
                      {m.items.map((it) => <ItemLink key={it.label} item={it} onNavigate={close} />)}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
            <Link href="/companies" className="rounded-sm px-3 py-2 text-[15px] font-medium text-fg-secondary transition-colors hover:text-fg lg:px-4">Companies</Link>
          </nav>

          <div className="flex items-center justify-self-end gap-2 md:gap-3">
            <div className="hidden 2xl:block"><WalletButton /></div>
            {authed ? (
              <Link href={homeForRoles(user.roles)} className="inline-flex h-[38px] items-center whitespace-nowrap rounded-sm bg-brand px-4 text-[14px] font-medium text-on-brand transition-colors hover:bg-brand-shade-1">Open app</Link>
            ) : (
              <>
                <Link href="/login" className="hidden whitespace-nowrap rounded-sm px-3 py-1.5 text-[15px] font-medium text-fg-secondary hover:text-fg sm:inline-block">Sign in</Link>
                <Link href="/register" className="inline-flex h-[38px] items-center whitespace-nowrap rounded-sm bg-fg px-4 text-[14px] font-medium text-on-brand transition-colors hover:bg-brand-100">Get started</Link>
              </>
            )}
            <button type="button" aria-label={sheet ? 'Close menu' : 'Open menu'} aria-expanded={sheet} onClick={() => setSheet((v) => !v)} className="ml-1 flex size-10 items-center justify-center rounded-sm text-fg hover:bg-surface-raised md:hidden">
              {sheet ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {sheet && (
            <motion.div initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.32, ease: EASE }}
              className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-canvas md:hidden">
              <ul className="space-y-5 px-4 py-6">
                {NAV_MENUS.map((m, i) => (
                  <motion.li key={m.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.05, duration: 0.3 }}>
                    <p className="mb-1 text-label font-medium uppercase tracking-[0.12em] text-fg-muted">{m.label}</p>
                    {m.items.map((it) => <ItemLink key={it.label} item={it} onNavigate={close} />)}
                  </motion.li>
                ))}
                <li><Link href="/companies" onClick={close} className="block rounded-md px-3 py-2.5 text-body-sm font-medium">Companies</Link></li>
                {!authed && <li className="flex gap-3 px-3"><Link href="/login" onClick={close} className="flex h-11 flex-1 items-center justify-center rounded-md ring-1 ring-inset ring-border">Sign in</Link><Link href="/register" onClick={close} className="flex h-11 flex-1 items-center justify-center rounded-md bg-brand font-medium text-on-brand">Get started</Link></li>}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div aria-hidden style={{ scaleX: progress }} className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-brand" />
      </motion.header>
    </MotionConfig>
  );
}
