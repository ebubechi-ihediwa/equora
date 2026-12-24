import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { StellarService } from './stellar.service.js';

type Svc = { accountExists(a: string): Promise<boolean>; assertAccountFunded(a: string): Promise<void> };
const service = (getAccount: () => Promise<unknown>) => {
  const s = Object.create(StellarService.prototype) as unknown as Svc;
  (s as unknown as { server: unknown }).server = { getAccount };
  return s;
};

describe('StellarService.accountExists', () => {
  it('is true when the account is on the ledger', async () => {
    await expect(service(vi.fn().mockResolvedValue({})).accountExists('G')).resolves.toBe(true);
  });
  it('is false once "not found" repeats (checked twice because the RPC can blip)', async () => {
    const call = vi.fn().mockRejectedValue(new Error('Account not found: G...'));
    await expect(service(call).accountExists('G')).resolves.toBe(false);
    expect(call).toHaveBeenCalledTimes(2);
  });
  it('is true if the first "not found" was a blip', async () => {
    const call = vi.fn().mockRejectedValueOnce(new Error('Account not found')).mockResolvedValue({});
    await expect(service(call).accountExists('G')).resolves.toBe(true);
  });
  it('reports a network failure as 503, not as "unfunded"', async () => {
    await expect(service(vi.fn().mockRejectedValue(new Error('socket hang up'))).accountExists('G')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

describe('StellarService.assertAccountFunded', () => {
  it('rejects an unfunded wallet with a 409 ACCOUNT_NOT_FUNDED', async () => {
    const err = (await service(vi.fn().mockRejectedValue(new Error('Account not found'))).assertAccountFunded('G').catch((e: unknown) => e)) as HttpException;
    expect(err.getStatus()).toBe(409);
    expect(err.getResponse()).toMatchObject({ code: 'ACCOUNT_NOT_FUNDED' });
  });
});
