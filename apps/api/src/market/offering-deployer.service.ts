import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Address, Operation, nativeToScVal, scValToNative, xdr } from '@stellar/stellar-sdk';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppConfig } from '../config/app-config.service.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StellarService } from '../stellar/stellar.service.js';

const WASM_DIRS = ['../../contracts/target/wasm32v1-none/release', '../contracts/target/wasm32v1-none/release', 'contracts/target/wasm32v1-none/release'];

/**
 * Deploys the equity token + offering contracts for an approved offering with the platform signer, then verifies them
 * against the reviewed terms and opens the offering. The same verification backs the manual "paste IDs" path.
 */
@Injectable()
export class OfferingDeployerService {
  private readonly log = new Logger(OfferingDeployerService.name);
  private readonly running = new Set<string>();
  private readonly wasmHashes = new Map<string, Buffer>();

  constructor(
    private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly audit: AuditService,
    private readonly notifications: NotificationsService, private readonly config: AppConfig,
  ) {}

  get enabled(): boolean {
    return this.config.get('AUTO_DEPLOY_OFFERINGS') !== 'false' && !!this.config.get('PLATFORM_SIGNER_SECRET') && !!this.stellar.paymentAssetId;
  }

  isRunning(id: string) { return this.running.has(id); }

  /** Verifies on-chain config against the reviewed terms, then opens the offering. Chain is authoritative. */
  async activate(id: string, ids: { tokenContractId: string; offeringContractId: string }, actorId: string | null) {
    const o = await this.prisma.equityOffering.findUnique({ where: { id }, include: { company: true } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    if (o.status !== 'APPROVED') throw new BadRequestException({ code: 'INVALID_STATE', message: 'Only an approved offering can be activated.' });
    const cfg = await this.stellar.read<Record<string, unknown>>(ids.offeringContractId, 'config');
    const mismatches: string[] = [];
    if (cfg.equity_token !== ids.tokenContractId) mismatches.push('equity token');
    if (cfg.payment_token !== this.stellar.paymentAssetId) mismatches.push('payment asset');
    if (BigInt(cfg.price_per_share as bigint) !== o.pricePerShare) mismatches.push('price per share');
    if (BigInt(cfg.total_shares as bigint) !== o.totalShares) mismatches.push('total shares');
    // Projects must pay out to the wallet the reviewer saw. Other listings are not constrained here.
    const expectedTreasury = o.company.assetClass === 'PROJECT' ? o.company.payoutAddress : null;
    if (expectedTreasury && cfg.treasury !== expectedTreasury) mismatches.push('payout treasury');
    if (mismatches.length) throw new BadRequestException({ code: 'CONTRACT_MISMATCH', message: `On-chain offering does not match the reviewed terms: ${mismatches.join(', ')}.` });
    if (!Boolean(await this.stellar.read<boolean>(ids.offeringContractId, 'is_open'))) throw new BadRequestException({ code: 'CONTRACT_NOT_OPEN', message: 'The offering contract has not been opened on-chain.' });
    const remaining = BigInt(await this.stellar.read<bigint>(ids.offeringContractId, 'remaining'));
    const r = await this.prisma.equityOffering.update({ where: { id }, data: { status: 'OPEN', tokenContractId: ids.tokenContractId, offeringContractId: ids.offeringContractId, availableShares: remaining } });
    await this.audit.record({ actorId, action: 'offering.activate', entityType: 'offering', entityId: id, metadata: { ...ids, auto: actorId === null } });
    return r;
  }

  /** The account that receives subscription money: a project's own payout wallet, else the platform treasury. */
  private treasuryFor(c: { assetClass: string; payoutAddress: string | null }): string | null {
    return c.assetClass === 'PROJECT' ? c.payoutAddress : this.stellar.platformAddress;
  }

  private wasm(name: string): Buffer {
    const override = this.config.get('CONTRACTS_WASM_DIR');
    const dirs = override ? [override] : WASM_DIRS.map((d) => resolve(process.cwd(), d));
    for (const d of dirs) { const f = resolve(d, `${name}.wasm`); if (existsSync(f)) return readFileSync(f); }
    throw new BadRequestException({ code: 'WASM_NOT_FOUND', message: `Compiled contract ${name}.wasm was not found. Run "stellar contract build" in contracts/ or set CONTRACTS_WASM_DIR.` });
  }

  private async install(name: string): Promise<Buffer> {
    const cached = this.wasmHashes.get(name); if (cached) return cached;
    const { returnValue } = await this.stellar.platformSend(Operation.uploadContractWasm({ wasm: this.wasm(name) }));
    const hash = Buffer.from(scValToNative(returnValue!) as Uint8Array); this.wasmHashes.set(name, hash); return hash;
  }

  private async create(name: string): Promise<string> {
    const wasmHash = await this.install(name);
    const { returnValue } = await this.stellar.platformSend(Operation.createCustomContract({ address: new Address(this.stellar.platformAddress), wasmHash, salt: randomBytes(32) }));
    return Address.fromScVal(returnValue!).toString();
  }

  private u32 = (v: number) => nativeToScVal(v, { type: 'u32' });
  private str = (v: string) => nativeToScVal(v, { type: 'string' });
  private sym = (v: string) => xdr.ScVal.scvSymbol(v);

  /** Deploys, wires and opens the contracts, then verifies and activates. Safe to call twice: a run in flight is skipped. */
  async deployAndActivate(id: string, actorId: string | null): Promise<{ tokenContractId: string; offeringContractId: string }> {
    if (this.running.has(id)) throw new BadRequestException({ code: 'DEPLOY_IN_PROGRESS', message: 'Deployment is already running for this offering.' });
    const o = await this.prisma.equityOffering.findUnique({ where: { id }, include: { company: true } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    if (o.status !== 'APPROVED') throw new BadRequestException({ code: 'INVALID_STATE', message: 'Only an approved offering can be deployed.' });
    if (!this.enabled) throw new BadRequestException({ code: 'AUTO_DEPLOY_DISABLED', message: 'Automatic deployment is not configured. Deploy manually and paste the contract IDs.' });
    this.running.add(id);
    const s = this.stellar; const admin = s.platformAddress;
    try {
      this.log.log(`deploying contracts for ${o.ticker}`);
      const token = await this.create('equity_token');
      await s.platformInvoke(token, 'initialize', [s.addr(admin), this.str(o.company.name), this.str(o.ticker), this.u32(0), s.bool(true)]);
      const offering = await this.create('offering');
      const cfg = xdr.ScVal.scvMap([
        ['admin', s.addr(admin)], ['equity_token', s.addr(token)], ['max_shares_per_investor', s.i128(o.maximumSubscription ?? o.totalShares)], ['min_shares', s.i128(o.minimumSubscription ?? 1n)],
        ['payment_token', s.addr(s.paymentAssetId!)], ['price_per_share', s.i128(o.pricePerShare)], ['total_shares', s.i128(o.totalShares)], ['treasury', s.addr(this.treasuryFor(o.company) ?? admin)],
      ].map(([k, v]) => new xdr.ScMapEntry({ key: this.sym(k as string), val: v as xdr.ScVal })));
      await s.platformInvoke(offering, 'initialize', [cfg]);
      await s.platformInvoke(token, 'set_minter', [s.addr(offering), s.bool(true)]);
      await s.platformInvoke(token, 'set_eligible', [s.addr(admin), s.bool(true)]);
      await s.platformInvoke(offering, 'set_open', [s.bool(true)]);
      const ids = { tokenContractId: token, offeringContractId: offering };
      await this.audit.record({ actorId, action: 'offering.deploy', entityType: 'offering', entityId: id, metadata: ids });
      await this.activate(id, ids, actorId);
      const members = await this.prisma.companyMember.findMany({ where: { companyId: o.companyId }, select: { userId: true } });
      await this.notifications.notifyMany(members.map((m) => m.userId), { type: 'OFFERING_OPEN', title: `${o.ticker} is live`, message: `${o.name} is open to investors.`, link: `/issuer/offerings/${id}` });
      return ids;
    } finally { this.running.delete(id); }
  }

  /** Fire-and-forget from the review endpoint. A failure is recorded and surfaced to admins, never thrown to the reviewer. */
  kick(id: string, actorId: string | null): void {
    if (!this.enabled) return;
    void this.deployAndActivate(id, actorId).catch(async (e: unknown) => {
      const message = (e as { response?: { message?: string }; message?: string })?.response?.message ?? (e as Error).message ?? 'Unknown error';
      this.log.error(`auto-deploy failed for offering ${id}: ${message}`);
      await this.audit.record({ actorId, action: 'offering.deploy_failed', entityType: 'offering', entityId: id, metadata: { message } }).catch(() => undefined);
      await this.notifications.notifyAdmins({ type: 'OFFERING_DEPLOY_FAILED', title: 'Offering deployment failed', message: `Automatic deployment failed: ${message}. Retry from the admin overview.`, link: '/admin/overview' });
    });
  }
}
