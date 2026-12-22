import type { Job } from './queue.js';

export type Handler = (job: Job) => Promise<void>;

/**
 * Job handlers, registered by milestone:
 *   M2: `tx.confirm`        — poll Stellar RPC for a submitted transaction and verify its ledger outcome
 *   M2: `holdings.reconcile` — compare the Holding projection with on-chain balances (report, never overwrite silently)
 *   M3: `trade.settle.watch`, `orders.expire`
 * An unknown job type fails loudly instead of being silently dropped.
 */
export const handlers: Record<string, Handler> = {};
