import type { Pool } from 'pg';

/**
 * PostgreSQL-backed job queue (Architecture §10): no external broker.
 * Multiple workers may poll concurrently; `FOR UPDATE SKIP LOCKED` guarantees a job is claimed by exactly one.
 * Handlers must be idempotent: a crashed worker's job is re-queued and may run again.
 */
export interface Job { id: string; type: string; payload: unknown; attempts: number; maxAttempts: number }

const BACKOFF_BASE_MS = 5_000;
const BACKOFF_CAP_MS = 10 * 60_000;
export const backoffMs = (attempt: number): number => Math.min(BACKOFF_CAP_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, attempt - 1));

export async function enqueue(pool: Pool, type: string, payload: unknown, opts: { runAt?: Date; dedupeKey?: string; maxAttempts?: number } = {}): Promise<string | null> {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO jobs (id, type, payload, "runAt", "dedupeKey", "maxAttempts", "updatedAt")
     VALUES (gen_random_uuid(), $1, $2::jsonb, COALESCE($3, now()), $4, COALESCE($5, 5), now())
     ON CONFLICT ("dedupeKey") DO NOTHING RETURNING id`,
    [type, JSON.stringify(payload), opts.runAt ?? null, opts.dedupeKey ?? null, opts.maxAttempts ?? null],
  );
  return rows[0]?.id ?? null; // null => an identical job already exists (idempotent enqueue)
}

export async function claim(pool: Pool): Promise<Job | null> {
  const { rows } = await pool.query<Job>(
    `UPDATE jobs SET status = 'RUNNING', "lockedAt" = now(), attempts = attempts + 1, "updatedAt" = now()
     WHERE id = (SELECT id FROM jobs WHERE status = 'PENDING' AND "runAt" <= now() ORDER BY "runAt", "createdAt" FOR UPDATE SKIP LOCKED LIMIT 1)
     RETURNING id, type, payload, attempts, "maxAttempts"`,
  );
  return rows[0] ?? null;
}

export const complete = (pool: Pool, id: string) =>
  pool.query(`UPDATE jobs SET status = 'DONE', "lockedAt" = NULL, "lastError" = NULL, "updatedAt" = now() WHERE id = $1`, [id]);

/** Retry with exponential backoff until maxAttempts, then park as FAILED with the error preserved for operators. */
export async function fail(pool: Pool, job: Job, error: unknown): Promise<'RETRY' | 'FAILED'> {
  const message = (error instanceof Error ? error.message : String(error)).slice(0, 1000);
  if (job.attempts >= job.maxAttempts) {
    await pool.query(`UPDATE jobs SET status = 'FAILED', "lockedAt" = NULL, "lastError" = $2, "updatedAt" = now() WHERE id = $1`, [job.id, message]);
    return 'FAILED';
  }
  await pool.query(
    `UPDATE jobs SET status = 'PENDING', "lockedAt" = NULL, "lastError" = $2, "runAt" = now() + ($3 || ' milliseconds')::interval, "updatedAt" = now() WHERE id = $1`,
    [job.id, message, String(backoffMs(job.attempts))],
  );
  return 'RETRY';
}

/** Re-queue jobs whose worker died mid-run. */
export async function recoverStale(pool: Pool, staleAfterMs = 5 * 60_000): Promise<number> {
  const r = await pool.query(
    `UPDATE jobs SET status = 'PENDING', "lockedAt" = NULL, "updatedAt" = now() WHERE status = 'RUNNING' AND "lockedAt" < now() - ($1 || ' milliseconds')::interval`,
    [String(staleAfterMs)],
  );
  return r.rowCount ?? 0;
}
