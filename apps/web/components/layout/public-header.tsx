'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/shared/logo';
import { WalletButton } from '@/features/wallet/components/wallet-button';
import { homeForRoles } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';

export function PublicHeader() {
  const { status, user } = useAppSelector((s) => s.auth);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={cn('fixed inset-x-0 top-0 z-30 transition-colors duration-200', scrolled ? 'border-b border-border bg-canvas/70 backdrop-blur-xl backdrop-saturate-150' : 'border-b border-transparent bg-transparent')}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Equora home"><Wordmark /></Link>
        <nav aria-label="Public" className="ml-6 hidden items-center gap-1 md:flex">
          <Button asChild variant="ghost" size="sm"><Link href="/companies">Companies</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link href="/#how">How it works</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link href="/#contracts">Contracts</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link href="/#trust">Security</Link></Button>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block"><WalletButton /></div>
          {status === 'authenticated' && user ? (
            <Button asChild size="sm"><Link href={homeForRoles(user.roles)}>Open app</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link href="/login">Sign in</Link></Button>
              <Button asChild size="sm"><Link href="/register">Get started</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
