import pg from 'pg';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { backoffMs, claim, complete, enqueue, fail, recoverStale } from '../src/queue.js';

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL ?? 'postgresql://equora:equora_dev_pw@127.0.0.1:54329/equora_test' });
beforeEach(async () => { await pool.query('DELETE FROM jobs'); });
afterAll(async () => { await pool.query('DELETE FROM jobs'); await pool.end(); });
const row = async (id: string) => (await pool.query('SELECT * FROM jobs WHERE id = $1', [id])).rows[0];

describe('postgres job queue', () => {
  it('claims jobs in run order and marks them RUNNING', async () => {
    const later = await enqueue(pool, 't', { n: 2 }, { runAt: new Date(Date.now() - 1000) });
    const first = await enqueue(pool, 't', { n: 1 }, { runAt: new Date(Date.now() - 5000) });
    const a = await claim(pool); const b = await claim(pool);
    expect([a?.id, b?.id]).toEqual([first, later]);
    expect((await row(first!)).status).toBe('RUNNING'); expect(await claim(pool)).toBeNull();
  });

  it('does not claim jobs scheduled in the future', async () => {
    await enqueue(pool, 't', {}, { runAt: new Date(Date.now() + 60_000) });
    expect(await claim(pool)).toBeNull();
  });

  it('CONCURRENT workers never claim the same job (SKIP LOCKED)', async () => {
    for (let i = 0; i < 10; i++) await enqueue(pool, 't', { i });
    const claimed = (await Promise.all(Array.from({ length: 25 }, () => claim(pool)))).filter(Boolean).map((j) => j!.id);
    expect(claimed).toHaveLength(10); expect(new Set(claimed).size).toBe(10);
  });

  it('enqueue is idempotent per dedupeKey', async () => {
    const a = await enqueue(pool, 'tx.confirm', { h: 'abc' }, { dedupeKey: 'tx.confirm:abc' });
    const b = await enqueue(pool, 'tx.confirm', { h: 'abc' }, { dedupeKey: 'tx.confirm:abc' });
    expect(a).toBeTruthy(); expect(b).toBeNull();
    expect((await pool.query('SELECT count(*)::int AS n FROM jobs')).rows[0].n).toBe(1);
  });

  it('retries with backoff, then parks as FAILED keeping the error', async () => {
    const id = (await enqueue(pool, 't', {}, { maxAttempts: 2 }))!;
    let job = (await claim(pool))!;
    expect(await fail(pool, job, new Error('rpc down'))).toBe('RETRY');
    let r = await row(id);
    expect(r.status).toBe('PENDING'); expect(r.lastError).toBe('rpc down'); expect(new Date(r.runAt).getTime()).toBeGreaterThan(Date.now());
    expect(await claim(pool)).toBeNull(); // not due yet
    await pool.query(`UPDATE jobs SET "runAt" = now() WHERE id = $1`, [id]);
    job = (await claim(pool))!; expect(job.attempts).toBe(2);
    expect(await fail(pool, job, new Error('still down'))).toBe('FAILED');
    r = await row(id); expect(r.status).toBe('FAILED'); expect(r.lastError).toBe('still down');
  });

  it('complete marks DONE and clears the error', async () => {
    const id = (await enqueue(pool, 't', {}))!; await claim(pool); await complete(pool, id);
    expect(await row(id)).toMatchObject({ status: 'DONE', lastError: null });
  });

  it('re-queues jobs whose worker died mid-run', async () => {
    const id = (await enqueue(pool, 't', {}))!; await claim(pool);
    expect(await recoverStale(pool, 60_000)).toBe(0);
    await pool.query(`UPDATE jobs SET "lockedAt" = now() - interval '10 minutes' WHERE id = $1`, [id]);
    expect(await recoverStale(pool, 60_000)).toBe(1);
    expect((await row(id)).status).toBe('PENDING');
  });

  it('backoff grows exponentially and is capped', () => {
    expect([1, 2, 3].map(backoffMs)).toEqual([5000, 10000, 20000]);
    expect(backoffMs(50)).toBe(10 * 60_000);
  });
});
