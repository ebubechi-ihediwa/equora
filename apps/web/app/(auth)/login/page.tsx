import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/features/auth/auth-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <>
      <div className="space-y-3"><h1 className="text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.04em]">Sign in</h1><p className="text-body text-fg-secondary">Enter your email and password to sign in to your Equora account.</p></div>
      <Suspense><AuthForm mode="login" /></Suspense>
    </>
  );
}
