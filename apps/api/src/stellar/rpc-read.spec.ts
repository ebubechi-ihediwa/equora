import { Logger, ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { StellarService } from './stellar.service.js';

/** rpcRead only needs a logger, so the service is built without its Stellar and config dependencies. */
const service = () => {
  const s = Object.create(StellarService.prototype) as unknown as { rpcRead<T>(what: string, call: () => Promise<T>): Promise<T> };
  (s as unknown as { log: Logger }).log = { warn: vi.fn() } as unknown as Logger;
  return s;
};

describe('StellarService.rpcRead', () => {
  it('returns the result without retrying when the call works', async () => {
    const call = vi.fn().mockResolvedValue('ok');
    await expect(service().rpcRead('x', call)).resolves.toBe('ok');
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('retries once after a transient failure', async () => {
    const call = vi.fn().mockRejectedValueOnce(new Error('Account not found: G...')).mockResolvedValue('ok');
    await expect(service().rpcRead('x', call)).resolves.toBe('ok');
    expect(call).toHaveBeenCalledTimes(2);
  });

  it('turns a repeated failure into a 503 CHAIN_UNAVAILABLE, not a 500', async () => {
    const call = vi.fn().mockRejectedValue(new Error('Account not found: G...'));
    const err = (await service().rpcRead('x', call).catch((e: unknown) => e)) as ServiceUnavailableException;
    expect(err).toBeInstanceOf(ServiceUnavailableException);
    expect(err.getResponse()).toMatchObject({ code: 'CHAIN_UNAVAILABLE' });
    expect(call).toHaveBeenCalledTimes(2);
  });

  it('passes HTTP errors through untouched and does not retry them', async () => {
    const call = vi.fn().mockRejectedValue(new UnprocessableEntityException({ code: 'CHAIN_READ_FAILED' }));
    await expect(service().rpcRead('x', call)).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(call).toHaveBeenCalledTimes(1);
  });
});
