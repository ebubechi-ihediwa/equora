import { describe, expect, it } from 'vitest';
import { validateAuth } from './auth-form';

describe('validateAuth', () => {
  it('login: requires a valid email and a password', () => {
    expect(validateAuth('login', { email: '', password: '' })).toEqual({ email: 'Enter a valid email address.', password: 'Enter your password.' });
    expect(validateAuth('login', { email: 'a@b.co', password: 'x' })).toEqual({});
  });
  it('register: enforces the 10-char password rule and a name', () => {
    const e = validateAuth('register', { email: 'a@b.co', password: 'short', displayName: ' ' });
    expect(e.password).toMatch(/10 characters/); expect(e.displayName).toBeTruthy();
    expect(validateAuth('register', { email: 'a@b.co', password: 'long-enough-pw', displayName: 'Ada Lovelace' })).toEqual({});
  });
  it.each(['no-at.com', 'a@b', 'a b@c.com'])('rejects malformed email %s', (email) => {
    expect(validateAuth('login', { email, password: 'x' }).email).toBeTruthy();
  });
});
