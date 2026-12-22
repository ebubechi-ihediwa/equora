'use client';
import { Bell, LogOut, Menu, Settings, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { LoadingState } from '@/components/shared/states';
import { Wordmark } from '@/components/shared/logo';
import { NetworkIndicator, WalletButton } from '@/features/wallet/components/wallet-button';
import { useLogoutMutation } from '@/features/auth/auth-api';
import { cn } from '@/lib/utils';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { homeForRoles } from '@/store/auth-slice';
import { setMobileNav } from '@/store/ui-slice';
import { NAV, areaForRoles, type NavItem } from './nav-config';

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      {items.map(({ label, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn('flex h-10 items-center gap-3 rounded-md px-3 text-body-sm font-medium transition-colors', active ? 'bg-brand-tile text-brand' : 'text-fg-tertiary hover:bg-surface-raised hover:text-fg')}
          >
            <Icon className="size-[18px]" aria-hidden />{label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Authenticated shell. `area` is enforced here for UX only — the API independently enforces every role check.
 */
export function AppShell({ area, children }: { area: keyof typeof NAV; children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { status, user } = useAppSelector((s) => s.auth);
  const mobileOpen = useAppSelector((s) => s.ui.mobileNavOpen);
  const [logout] = useLogoutMutation();

  const allowed = !!user && (area === 'INVESTOR' ? user.roles.includes('INVESTOR') : user.roles.includes(area));
  useEffect(() => {
    if (status === 'anonymous') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (status === 'authenticated' && user && !allowed) router.replace(homeForRoles(user.roles));
  }, [status, user, allowed, router, pathname]);

  if (status !== 'authenticated' || !user || !allowed) return <div className="grid min-h-dvh place-items-center"><LoadingState label="Loading your workspace" /></div>;

  const items = NAV[area] ?? NAV[areaForRoles(user.roles)];
  const initials = user.displayName.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-surface-sidebar p-4 lg:flex">
        <Link href={homeForRoles(user.roles)} className="px-2 py-1" aria-label="Equora home"><Wordmark /></Link>
        <NavLinks items={items} />
        <p className="mt-auto rounded-lg border border-border bg-surface-deep p-3 text-micro text-fg-muted">Demo environment. Assets are fictional Stellar Testnet tokens.</p>
      </aside>

      <Dialog open={mobileOpen} onOpenChange={(o) => dispatch(setMobileNav(o))}>
        <DialogContent className="left-0 top-0 h-dvh max-h-dvh w-72 max-w-[85vw] translate-x-0 translate-y-0 rounded-none rounded-r-lg">
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <Wordmark />
          <NavLinks items={items} onNavigate={() => dispatch(setMobileNav(false))} />
        </DialogContent>
      </Dialog>

      <div className="flex min-w-0 flex-col">
        <div role="note" className="border-b border-warning/30 bg-warning/10 px-4 py-1.5 text-center text-micro text-fg-secondary">
          Demo only — Stellar Testnet. Equity tokens are fictional and carry no legal ownership.
        </div>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-canvas/90 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => dispatch(setMobileNav(true))}><Menu aria-hidden /></Button>
          <div className="hidden sm:block"><NetworkIndicator /></div>
          <div className="ml-auto flex items-center gap-2">
            <WalletButton />
            <Button variant="ghost" size="icon" aria-label="Notifications"><Bell aria-hidden /></Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-pill focus-visible:outline-offset-4" aria-label="Account menu"><Avatar><AvatarFallback>{initials}</AvatarFallback></Avatar></button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel><span className="block text-fg">{user.displayName}</span><span className="block">{user.email}</span><span className="mt-1 block text-micro uppercase tracking-wide text-brand">{user.roles.join(' · ')}</span></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled><User aria-hidden /> Profile</DropdownMenuItem>
                <DropdownMenuItem disabled><Settings aria-hidden /> Settings</DropdownMenuItem>
                <DropdownMenuItem onSelect={async () => { await logout().unwrap().catch(() => undefined); router.replace('/login'); }}><LogOut aria-hidden /> Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
