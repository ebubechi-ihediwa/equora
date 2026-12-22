import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn (tailwind-merge with Equora tokens)', () => {
  it('keeps a custom font-size alongside a colour class', () => {
    expect(cn('text-label', 'text-fg-secondary')).toBe('text-label text-fg-secondary');
    expect(cn('text-body-sm text-fg')).toBe('text-body-sm text-fg');
  });
  it('still resolves real conflicts: later size wins, later colour wins', () => {
    expect(cn('text-label', 'text-body')).toBe('text-body');
    expect(cn('text-fg-muted', 'text-fg')).toBe('text-fg');
  });
  it('treats custom radii as one group', () => {
    expect(cn('rounded-md', 'rounded-lg')).toBe('rounded-lg');
  });
});
