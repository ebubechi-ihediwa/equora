import 'dotenv/config';
import { pino } from 'pino';
import pg from 'pg';
import { handlers } from './handlers.js';
import { claim, complete, fail, recoverStale } from './queue.js';

const log = pino({ level: process.env.LOG_LEVEL ?? 'info' });
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) { log.fatal('DATABASE_URL is required'); process.exit(1); }

const pool = new pg.Pool({ connectionString: databaseUrl, max: 4 });
const POLL_MS = Number(process.env.WORKER_POLL_MS ?? 2000);
let stopping = false;

async function tick(): Promise<boolean> {
  const job = await claim(pool);
  if (!job) return false;
  const started = Date.now();
  try {
    const handler = handlers[job.type];
    if (!handler) throw new Error(`No handler registered for job type "${job.type}"`);
    await handler(job);
    await complete(pool, job.id);
    log.info({ jobId: job.id, type: job.type, ms: Date.now() - started }, 'job done');
  } catch (err) {
    const outcome = await fail(pool, job, err);
    log.error({ jobId: job.id, type: job.type, attempts: job.attempts, outcome, err: err instanceof Error ? err.message : String(err) }, 'job failed');
  }
  return true;
}

async function loop() {
  log.info({ pollMs: POLL_MS }, 'Equora worker started');
  let lastRecovery = 0;
  while (!stopping) {
    try {
      if (Date.now() - lastRecovery > 60_000) {
        lastRecovery = Date.now();
        const n = await recoverStale(pool);
        if (n) log.warn({ recovered: n }, 're-queued stale jobs');
      }
      const worked = await tick();
      if (!worked) await new Promise((r) => setTimeout(r, POLL_MS));
    } catch (err) {
      log.error({ err: err instanceof Error ? err.message : String(err) }, 'worker loop error');
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
  }
  await pool.end();
  log.info('Equora worker stopped');
}

for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { stopping = true; });
void loop();
