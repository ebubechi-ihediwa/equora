import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { StatusBadge } from './badge';
import { Button } from './button';
import { Field } from './label';
import { Input } from './input';

describe('Button', () => {
  it('fires onClick, and is inert while loading (no double submit)', async () => {
    const fn = vi.fn();
    const { rerender } = render(<Button onClick={fn}>Subscribe</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect(fn).toHaveBeenCalledTimes(1);
    rerender(<Button onClick={fn} loading>Subscribe</Button>);
    const b = screen.getByRole('button', { name: 'Subscribe' });
    expect(b).toBeDisabled(); expect(b).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(b);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('StatusBadge', () => {
  it.each([['OPEN', 'Funding open'], ['PENDING_REVIEW', 'Pending approval'], ['CONFIRMED', 'Confirmed'], ['FAILED', 'Failed'], ['SETTLED', 'Settled on-chain']])('%s has a text label (never colour alone)', (status, label) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
  it('a MATCHED trade is labelled as awaiting settlement, never as complete', () => {
    render(<StatusBadge status="MATCHED" />);
    expect(screen.getByText(/awaiting settlement/i)).toBeInTheDocument();
    expect(screen.queryByText(/settled|filled|confirmed/i)).toBeNull();
  });
  it('falls back to a readable label for unknown statuses', () => {
    render(<StatusBadge status="SOME_NEW_STATE" />);
    expect(screen.getByText('some new state')).toBeInTheDocument();
  });
});

describe('Field + Input', () => {
  it('associates the label and announces errors', () => {
    render(<Field id="qty" label="Quantity" error="Must be positive."><Input id="qty" invalid /></Field>);
    expect(screen.getByLabelText('Quantity')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Must be positive.');
  });
});

describe('state components', () => {
  it('empty, error (with retry) and loading states render accessibly', async () => {
    const retry = vi.fn();
    render(<><EmptyState title="Nothing here" description="Try later" /><ErrorState message="boom" onRetry={retry} /><LoadingState label="Loading things" /></>);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
    expect(screen.getByText(/Loading things/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });
});
