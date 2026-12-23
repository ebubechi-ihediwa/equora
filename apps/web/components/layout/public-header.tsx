'use client';
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from 'motion/react';
import { ArrowUpRight, Check, ChevronDown, ChevronRight, Copy, Menu, Minus, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Wordmark } from '@/components/shared/logo';
import { WalletButton } from '@/features/wallet/components/wallet-button';
import { homeForRoles } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { NAV_MENUS, type NavAside, type NavItem, type NavMenu } from './nav-data';

const EASE = [0.22, 1, 0.36, 1] as const;

function ItemLink({ item, onNavigate, mega }: { item: NavItem; onNavigate: () => void; mega?: boolean }) {
  const inner = (
    <>
      <span className={cn('flex items-center gap-1 font-medium', mega ? 'text-[16px] text-brand group-hover/it:underline' : 'text-body-sm text-fg')}>{item.label}{item.external && <ArrowUpRight className="size-3.5 opacity-70" aria-hidden />}</span>
      <span className={cn('text-fg-tertiary', mega ? 'text-body-sm' : 'text-label')}>{item.hint}</span>
    </>
  );
  const cls = mega ? 'group/it flex flex-col gap-0.5 py-2' : 'flex flex-col gap-0.5 rounded-md px-3 py-2.5 transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised';
  return item.external
    ? <a href={item.href} target="_blank" rel="noreferrer" className={cls} onClick={onNavigate}>{inner}</a>
    : <Link href={item.href} className={cls} onClick={onNavigate}>{inner}</Link>;
}

function CopyBox({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = () => { void navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }).catch(() => undefined); };
  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-code-bg px-3.5 py-3 ring-1 ring-inset ring-border">
      <code className="num truncate text-body-sm"><span className="text-fg-muted">$ </span>{value.slice(0, 6)}…{value.slice(-6)}</code>
      <button type="button" onClick={copy} aria-label={label} className="text-fg-muted hover:text-fg">{done ? <Check className="size-4 text-brand" aria-hidden /> : <Copy className="size-4" aria-hidden />}</button>
    </div>
  );
}

function AsideLink({ href, external, onNavigate, className, children }: { href: string; external?: boolean; onNavigate: () => void; className?: string; children: React.ReactNode }) {
  return external
    ? <a href={href} target="_blank" rel="noreferrer" onClick={onNavigate} className={className}>{children}</a>
    : <Link href={href} onClick={onNavigate} className={className}>{children}</Link>;
}

function Aside({ aside, onNavigate }: { aside: NavAside; onNavigate: () => void }) {
  const external = aside.external;
  const href = aside.href;
  return (
    <div className="rounded-lg bg-surface-card p-5 ring-1 ring-inset ring-border">
      <p className="text-body-sm text-fg-tertiary">{aside.eyebrow}</p>
      {aside.kind === 'code' ? (
        <div className="mt-3 space-y-3"><CopyBox value={aside.value} label={aside.copyLabel} /><div><AsideLink href={href} external={external} onNavigate={onNavigate} className="text-[16px] font-medium text-brand hover:underline">{aside.title}</AsideLink><p className="text-body-sm text-fg-tertiary">{aside.body}</p></div></div>
      ) : (
        <div className="mt-3 space-y-3">
          <div aria-hidden className="h-24 rounded-md bg-gradient-to-br from-accent/60 via-accent/20 to-brand/30 ring-1 ring-inset ring-white/10" />
          <div><p className="text-[16px] font-medium">{aside.title}</p><p className="mt-1 text-body-sm text-fg-tertiary">{aside.body}</p></div>
          <AsideLink href={href} external={external} onNavigate={onNavigate} className="inline-flex items-center gap-1 text-body-sm font-medium text-fg hover:text-brand">{aside.cta}<ChevronRight className="size-4" aria-hidden /></AsideLink>
        </div>
      )}
    </div>
  );
}

/** Full-width mega menu: grouped links, a tinted aside, and a bottom link row. */
function MegaPanel({ menu, onNavigate }: { menu: NavMenu; onNavigate: () => void }) {
  return (
    <div className="mx-auto max-w-[84rem] px-[clamp(20px,3vw,40px)] pb-6 pt-8">
      <div className="grid gap-x-10 gap-y-8" style={{ gridTemplateColumns: `repeat(${menu.groups.length}, minmax(0, 1fr))${menu.aside ? ' minmax(0, 1.15fr)' : ''}` }}>
        {menu.groups.map((g) => (
          <div key={g.label}>
            <p className="mb-3 text-body-sm text-fg-muted">{g.label}</p>
            <ul className="space-y-1.5">{g.items.map((it) => <li key={it.label}><ItemLink item={it} onNavigate={onNavigate} mega /></li>)}</ul>
          </div>
        ))}
        {menu.aside && <Aside aside={menu.aside} onNavigate={onNavigate} />}
      </div>
      <div className="mt-6 border-t border-border pt-4">
        <Link href={menu.footer.href} onClick={onNavigate} className="inline-flex items-center gap-1 text-body-sm font-medium text-brand hover:underline">{menu.footer.label}<ChevronRight className="size-4" aria-hidden /></Link>
      </div>
    </div>
  );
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
  const glass = scrolled || sheet || open !== null;
  const openMenu = NAV_MENUS.find((m) => m.label === open);
  const authed = status === 'authenticated' && user;

  return (
    <MotionConfig reducedMotion="user">
      <motion.header ref={barRef} onMouseLeave={release} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}
        className={cn('fixed inset-x-0 top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-200', glass ? 'border-b border-border bg-canvas/70 backdrop-blur-xl backdrop-saturate-150' : 'border-b border-transparent bg-transparent')}>
        <div className="mx-auto grid h-16 max-w-[84rem] grid-cols-[auto_1fr] items-center gap-4 px-[clamp(20px,3vw,40px)] md:h-[72px] md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" aria-label="Equora home" className="shrink-0 justify-self-start rounded-sm"><Wordmark /></Link>

          <nav aria-label="Primary" className="hidden items-center justify-center gap-1 md:flex lg:gap-3">
            {NAV_MENUS.map((m) => (
              <button key={m.label} type="button" aria-expanded={open === m.label} aria-haspopup="true" onMouseEnter={() => hold(m.label)} onClick={() => setOpen(open === m.label ? null : m.label)} onFocus={() => hold(m.label)}
                className={cn('flex items-center gap-2 rounded-sm px-3 py-2 text-[15px] font-medium transition-colors lg:px-4', open === m.label ? 'bg-surface-raised text-fg' : 'text-fg-secondary hover:text-fg')}>
                {m.label}{open === m.label ? <Minus className="size-3.5 text-fg-muted" aria-hidden /> : <Plus className="size-3.5 text-fg-muted" aria-hidden />}
              </button>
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
          {openMenu && (
            <motion.div key="mega" onMouseEnter={() => hold(openMenu.label)} initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.24, ease: EASE }}
              className="absolute inset-x-0 top-full hidden border-b border-border bg-canvas shadow-overlay md:block">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={openMenu.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}><MegaPanel menu={openMenu} onNavigate={close} /></motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {sheet && (
            <motion.div initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.32, ease: EASE }}
              className="h-[calc(100dvh-4rem)] border-t border-border bg-canvas md:hidden">
              <MobileMenu authed={Boolean(authed)} close={close} />
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div aria-hidden style={{ scaleX: progress }} className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-brand" />
      </motion.header>
    </MotionConfig>
  );
}

/** Mobile menu: parents are accordion rows; opening one reveals its sub-links grouped under small headings (Bachs-style). */
function MobileMenu({ authed, close }: { authed: boolean; close: () => void }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const row = 'flex w-full items-center justify-between border-b border-border px-5 py-4 text-left text-[17px] font-medium';
  return (
    <div className="flex h-full flex-col">
      <ul className="flex-1 overflow-y-auto overscroll-contain">
        {NAV_MENUS.map((m) => {
          const isOpen = openKey === m.label;
          return (
            <li key={m.label}>
              <button type="button" aria-expanded={isOpen} aria-controls={`mm-${m.label}`} onClick={() => setOpenKey(isOpen ? null : m.label)} className={row}>
                {m.label}<ChevronDown className={cn('size-4 text-fg-muted transition-transform duration-200', isOpen && 'rotate-180')} aria-hidden />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div id={`mm-${m.label}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: EASE }} className="overflow-hidden border-b border-border bg-surface-deep/60">
                    <div className="space-y-5 px-5 py-4">
                      {m.groups.map((g) => (
                        <div key={g.label}>
                          <p className="mb-1.5 text-micro font-medium uppercase tracking-[0.12em] text-fg-muted">{g.label}</p>
                          <ul>
                            {g.items.map((it) => (
                              <li key={it.label}>
                                {it.external
                                  ? <a href={it.href} target="_blank" rel="noreferrer" onClick={close} className="flex items-center gap-1.5 py-2 text-body">{it.label}<ArrowUpRight className="size-3.5 text-fg-muted" aria-hidden /></a>
                                  : <Link href={it.href} onClick={close} className="block py-2 text-body">{it.label}</Link>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
        <li><Link href="/companies" onClick={close} className={row}>Companies<ChevronRight className="size-4 text-fg-muted" aria-hidden /></Link></li>
      </ul>
      {!authed && (
        <div className="flex gap-3 border-t border-border bg-canvas p-4">
          <Link href="/login" onClick={close} className="flex h-12 flex-1 items-center justify-center rounded-sm text-body-sm ring-1 ring-inset ring-border">Sign in</Link>
          <Link href="/register" onClick={close} className="flex h-12 flex-1 items-center justify-center rounded-sm bg-fg text-body-sm font-medium text-canvas">Get started</Link>
        </div>
      )}
    </div>
  );
}
