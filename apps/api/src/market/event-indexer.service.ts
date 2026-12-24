import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { rpc, scValToNative } from '@stellar/stellar-sdk';
import { AppConfig } from '../config/app-config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';

const MAX_PAGES = 10;
const MAX_PAGES_GET = 25; // getEvents pages are bounded ledger spans, mostly empty on a quiet testnet
const isAccount = (a: unknown): a is string => typeof a === 'string' && /^G[A-Z2-7]{55}$/.test(a);

/** getEvents scans a bounded span per request, so an empty page is NOT the end. The cursor's TOID carries the ledger reached in its upper 32 bits. */
export function ledgerOfCursor(cursor: string): number {
  try { return Number(BigInt(cursor.split('-')[0]!) >> 32n); } catch { return 0; }
}

/** Pure: which wallets did these token events touch? (mint → `to`; transfer → `from` and `to`.) Contract addresses are ignored. */
export function walletsTouched(events: { topic: unknown[] }[]): string[] {
  const out = new Set<string>();
  for (const e of events) {
    const kind = e.topic[0];
    if (kind === 'mint') { if (isAccount(e.topic[1])) out.add(e.topic[1]); }
    else if (kind === 'transfer' || kind === 'burn') for (const a of e.topic.slice(1, 3)) if (isAccount(a)) out.add(a);
  }
  return [...out];
}

/**
 * Keeps the holdings table in step with the chain by reading token events (RPC queryEvents) instead of waiting for a user to
 * open the app. Events only say WHICH wallets changed; each balance is then re-read from the contract, so a replayed or
 * duplicated event can never corrupt a balance. Cursors are per token and stored in the database.
 */
@Injectable()
export class EventIndexerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger(EventIndexerService.name);
  private timer?: NodeJS.Timeout; private running = false;
  private state = { lastRunAt: null as Date | null, lastError: null as string | null, tokens: 0, eventsSeen: 0, holdingsUpdated: 0, latestLedger: 0 };

  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly config: AppConfig) {}

  get enabled() { return this.config.get('EVENT_INDEXER') !== 'false'; }
  status() { return { enabled: this.enabled, ...this.state }; }

  onApplicationBootstrap() {
    if (!this.enabled || process.env.NODE_ENV === 'test') return;
    const every = Number(this.config.get('EVENT_INDEXER_INTERVAL_MS') ?? 15_000);
    this.timer = setInterval(() => void this.tick(), every);
    setTimeout(() => void this.tick(), 3_000);
  }
  onApplicationShutdown() { if (this.timer) clearInterval(this.timer); }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const health = await this.stellar.server.getHealth();
      const tokens = await this.prisma.equityOffering.findMany({ where: { tokenContractId: { not: null } }, select: { tokenContractId: true } });
      this.state.tokens = tokens.length; this.state.latestLedger = health.latestLedger;
      for (const t of tokens) {
        try { await this.indexToken(t.tokenContractId!, health.oldestLedger, health.latestLedger); }
        catch (e) { this.state.lastError = `${t.tokenContractId!.slice(0, 8)}…: ${(e as Error).message}`; this.log.warn(`indexing ${t.tokenContractId} failed: ${(e as Error).message}`); }
      }
      this.state.lastRunAt = new Date(); if (!this.state.lastError?.includes('…:')) this.state.lastError = null;
    } catch (e) {
      const m = (e as Error).message;
      if (m !== this.state.lastError) this.log.warn(`event indexer tick failed: ${m}`); // log a repeating outage once, not every tick
      this.state.lastError = m;
    }
    finally { this.running = false; }
  }

  /** queryEvents is a beta RPC method many nodes lack; fall back to the stable getEvents when the node says "method not found". */
  private useQuery = true;
  private async readEvents(token: string, minLedger: number): Promise<{ events: { topic: unknown[]; ledger: number }[]; reached: number }> {
    const server = this.stellar.server; const events: { topic: unknown[]; ledger: number }[] = [];
    const take = (list: { topic: unknown[]; ledger: number }[]) => { for (const e of list) events.push({ topic: e.topic, ledger: e.ledger }); };
    const decode = (list: { topic: Parameters<typeof scValToNative>[0][]; ledger: number }[]) => list.map((e) => ({ topic: e.topic.map((t) => scValToNative(t) as unknown), ledger: e.ledger }));
    if (this.useQuery) {
      try {
        let res = await server.queryEvents({ minLedger, limit: 200, filters: [{ type: 'contract', contractId: token }] });
        let reached = res.scannedLedger;
        for (let page = 0; ; page++) {
          take(decode(res.events)); reached = res.scannedLedger;
          if (res.scanStatus !== rpc.Api.QueryEventsScanStatus.HAS_MORE || !res.cursor || page >= MAX_PAGES) break;
          res = await server.queryEvents({ cursor: res.cursor, limit: 200 });
        }
        return { events, reached };
      } catch (e) {
        if (!/method not found/i.test((e as Error).message)) throw e;
        this.useQuery = false; this.log.log('this RPC node has no queryEvents; using getEvents');
      }
    }
    let res = await server.getEvents({ startLedger: minLedger, limit: 200, filters: [{ type: 'contract', contractIds: [token] }] });
    for (let page = 0; ; page++) {
      take(decode(res.events));
      const at = res.cursor ? ledgerOfCursor(res.cursor) : res.latestLedger;
      if (!res.cursor || at >= res.latestLedger - 1 || page >= MAX_PAGES_GET) return { events, reached: Math.min(Math.max(at, minLedger), res.latestLedger) };
      res = await server.getEvents({ cursor: res.cursor, limit: 200, filters: [{ type: 'contract', contractIds: [token] }] });
    }
  }

  async indexToken(token: string, oldest: number, latest: number): Promise<void> {
    const key = `events:${token}`;
    const row = await this.prisma.chainCursor.findUnique({ where: { key } });
    const minLedger = Math.max(row ? row.ledger + 1 : oldest, oldest + 30); // margin: the retention window moves while we work
    if (minLedger > latest) return;
    const { events, reached } = await this.readEvents(token, minLedger);
    const wallets = walletsTouched(events);
    const ledger = events.reduce((m, e) => Math.max(m, e.ledger), 0) || reached;
    for (const w of wallets) {
      const balance = await this.stellar.balanceOf(token, w);
      await this.prisma.holding.upsert({ where: { walletAddress_tokenContractId: { walletAddress: w, tokenContractId: token } }, update: { balance, lastVerifiedLedger: ledger }, create: { walletAddress: w, tokenContractId: token, balance, lastVerifiedLedger: ledger } });
    }
    this.state.eventsSeen += events.length; this.state.holdingsUpdated += wallets.length;
    // Only advance as far as the scan actually got, so a partial page is read again next tick.
    await this.prisma.chainCursor.upsert({ where: { key }, update: { ledger: Math.max(reached, row?.ledger ?? 0) }, create: { key, ledger: reached } });
    if (wallets.length) this.log.log(`${token.slice(0, 8)}…: ${events.length} events, refreshed ${wallets.length} holding(s)`);
  }
}
