import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/features/auth/auth-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <>
      <div className="space-y-1"><h1 className="text-heading-s font-medium">Welcome back</h1><p className="text-body-sm text-fg-tertiary">Sign in to your Equora account.</p></div>
      <Suspense><AuthForm mode="login" /></Suspense>
    </>
  );
}
