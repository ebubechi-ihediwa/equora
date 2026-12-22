'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { homeForRoles } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';
import type { ApiError } from '@/store/api';
import { useLoginMutation, useRegisterMutation } from './auth-api';

type Errors = Partial<Record<'email' | 'password' | 'displayName' | 'form', string>>;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors server rules for fast feedback; the server remains the authority. */
export function validateAuth(mode: 'login' | 'register', v: { email: string; password: string; displayName?: string }): Errors {
  const e: Errors = {};
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (mode === 'register') {
    if (v.password.length < 10) e.password = 'Use at least 10 characters.';
    if ((v.displayName ?? '').trim().length < 2) e.displayName = 'Enter your name (at least 2 characters).';
  } else if (!v.password) e.password = 'Enter your password.';
  return e;
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const params = useSearchParams();
  const user = useAppSelector((s) => s.auth.user);
  const [login, { isLoading: loggingIn }] = useLoginMutation();
  const [register, { isLoading: registering }] = useRegisterMutation();
  const [values, setValues] = useState({ email: '', password: '', displayName: '' });
  const [role, setRole] = useState<'INVESTOR' | 'ISSUER'>(params.get('role') === 'ISSUER' ? 'ISSUER' : 'INVESTOR');
  const [errors, setErrors] = useState<Errors>({});
  const busy = loggingIn || registering;

  useEffect(() => {
    if (user) {
      const next = params.get('next');
      router.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : homeForRoles(user.roles));
    }
  }, [user, router, params]);

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validateAuth(mode, values);
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      if (mode === 'login') await login({ email: values.email.trim(), password: values.password }).unwrap();
      else await register({ email: values.email.trim(), password: values.password, displayName: values.displayName.trim(), role }).unwrap();
    } catch (err) {
      const apiErr = err as ApiError;
      setErrors({ form: apiErr.message ?? 'Something went wrong. Please try again.' });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {mode === 'register' && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-label font-medium text-fg-secondary">I want to</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {([['INVESTOR', 'Invest in companies'], ['ISSUER', 'Raise capital']] as const).map(([value, label]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="peer sr-only" />
                <span className="flex h-10 items-center justify-center rounded-md border border-border text-body-sm text-fg-secondary transition-colors peer-checked:border-brand peer-checked:bg-brand-tile peer-checked:text-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {mode === 'register' && (
        <Field id="displayName" label="Full name" error={errors.displayName}>
          <Input id="displayName" autoComplete="name" value={values.displayName} onChange={set('displayName')} invalid={!!errors.displayName} aria-describedby={errors.displayName ? 'displayName-error' : undefined} />
        </Field>
      )}
      <Field id="email" label="Email" error={errors.email}>
        <Input id="email" type="email" autoComplete="email" value={values.email} onChange={set('email')} invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} />
      </Field>
      <Field id="password" label="Password" hint={mode === 'register' ? 'At least 10 characters.' : undefined} error={errors.password}>
        <Input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={values.password} onChange={set('password')} invalid={!!errors.password} aria-describedby={errors.password ? 'password-error' : undefined} />
      </Field>
      {errors.form && <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-label text-fg-secondary">{errors.form}</p>}
      <Button type="submit" size="lg" loading={busy}>{mode === 'login' ? 'Sign in' : 'Create account'}</Button>
      <p className="text-center text-body-sm text-fg-tertiary">
        {mode === 'login' ? <>New to Equora? <Link className="text-brand hover:underline" href="/register">Create an account</Link></> : <>Already have an account? <Link className="text-brand hover:underline" href="/login">Sign in</Link></>}
      </p>
    </form>
  );
}
