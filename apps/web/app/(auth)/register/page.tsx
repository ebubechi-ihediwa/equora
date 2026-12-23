import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/features/auth/auth-form';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <>
      <div className="space-y-3"><h1 className="text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.04em]">Create your account</h1><p className="text-body text-fg-secondary">Connecting a wallet is a separate step — you can do it after signing up.</p></div>
      <Suspense><AuthForm mode="register" /></Suspense>
    </>
  );
}
