import { describe, expect, it } from 'vitest';
import { sameSite } from './site.js';

describe('sameSite', () => {
  it.each([
    ['https://www.circle.com', 'circle.com'], ['https://circle.com/usdc', 'www.circle.com'], ['https://CIRCLE.com', 'circle.com'],
    ['https://stellar.circle.com', 'circle.com'], ['https://circle.com', 'stellar.circle.com'],
  ])('matches %s with %s', (homepage, domain) => expect(sameSite(homepage, domain)).toBe(true));

  it.each([
    ['https://circle.com', 'evilcircle.com'], ['https://circle.com', 'circle.com.evil.test'], ['https://circle.com', 'circle.net'],
    ['https://com', 'circle.com'], ['https://circle.com', 'com'], ['', 'circle.com'], [null, 'circle.com'], [undefined, 'circle.com'], ['not a url', 'circle.com'],
  ])('rejects %s against %s', (homepage, domain) => expect(sameSite(homepage as string, domain)).toBe(false));
});
