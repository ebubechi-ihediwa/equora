import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/features/auth/auth-form';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <>
      <div className="space-y-1"><h1 className="text-heading-s font-medium">Create your account</h1><p className="text-body-sm text-fg-tertiary">Connecting a wallet is a separate step — you can do it after signing up.</p></div>
      <Suspense><AuthForm mode="register" /></Suspense>
    </>
  );
}
