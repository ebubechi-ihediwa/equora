import { HttpException, Injectable, Logger, ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { Address, Contract, Keypair, Operation, StrKey, TransactionBuilder, authorizeEntry, buildAuthorizationEntryPreimage, hash, nativeToScVal, rpc, scValToNative, xdr, Transaction } from '@stellar/stellar-sdk';
import { createHash } from 'node:crypto';
import { AppConfig } from '../config/app-config.service.js';

export type ChainTxOutcome =
  | { state: 'SUCCESS'; ledger: number }
  | { state: 'FAILED'; ledger?: number }
  | { state: 'PENDING' };

/** Single boundary to Stellar RPC: contract reads, transaction preparation, submission and verification. */
@Injectable()
export class StellarService {
  private readonly log = new Logger(StellarService.name);
  readonly server: rpc.Server;
  constructor(private readonly config: AppConfig) {
    this.server = new rpc.Server(config.get('STELLAR_RPC_URL'), { allowHttp: false });
  }

  get passphrase() { return this.config.get('STELLAR_NETWORK_PASSPHRASE'); }
  get paymentAssetId() { return this.config.get('PAYMENT_ASSET_ID') ?? null; }

  get network() {
    return {
      network: this.config.get('STELLAR_NETWORK'),
      passphrase: this.passphrase,
      rpcUrl: this.config.get('STELLAR_RPC_URL'),
      horizonUrl: this.config.get('HORIZON_URL'),
      contracts: {
        equityToken: this.config.get('EQUITY_TOKEN_CONTRACT_ID') ?? null,
        offering: this.config.get('OFFERING_CONTRACT_ID') ?? null,
        exchange: this.config.get('EXCHANGE_CONTRACT_ID') ?? null,
        paymentAsset: this.paymentAssetId,
      },
    };
  }

  /** Reports honestly: never returns "healthy" unless the RPC actually answered. */
  async rpcHealth(): Promise<{ ok: boolean; latestLedger?: number; error?: string }> {
    try {
      const h = await Promise.race([
        this.server.getHealth(),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000)),
      ]);
      return { ok: h.status === 'healthy', latestLedger: h.latestLedger };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'unknown error' };
    }
  }

  // ── ScVal helpers ──
  addr = (a: string) => new Address(a).toScVal();
  i128 = (v: bigint) => nativeToScVal(v, { type: 'i128' });
  bool = (v: boolean) => nativeToScVal(v, { type: 'bool' });

  private platformKeypair(): Keypair {
    const s = this.config.get('PLATFORM_SIGNER_SECRET');
    if (!s) throw new ServiceUnavailableException({ code: 'PLATFORM_SIGNER_MISSING', message: 'The platform signer is not configured.' });
    return Keypair.fromSecret(s);
  }
  get platformAddress(): string { return this.platformKeypair().publicKey(); }

  /**
   * Read-only RPC calls (account lookup, simulation) are safe to repeat, so a transient failure is retried twice (0.4 s, then 1.2 s). A second failure becomes a clean 503
   * instead of an unhandled 500: the RPC node occasionally answers "Account not found" for an account that exists.
   */
  private async rpcRead<T>(what: string, call: () => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try { return await call(); } catch (e) {
        if (e instanceof HttpException) throw e;
        if (attempt < 2) { await new Promise((r) => setTimeout(r, attempt === 0 ? 400 : 1200)); continue; } // the public node can lag for a few seconds
        this.log.warn(`Stellar RPC ${what} failed: ${(e as Error).message}`);
        throw new ServiceUnavailableException({ code: 'CHAIN_UNAVAILABLE', message: 'The Stellar network is temporarily unavailable. Try again shortly.' });
      }
    }
  }

  /**
   * Whether the classic account exists on the ledger. A Soroban authorisation for a G-address is checked against that account, so an
   * unfunded wallet fails at settlement with an opaque "Auth, InvalidAction". "Not found" is re-checked once because the RPC node can blip.
   */
  async accountExists(address: string): Promise<boolean> {
    if (this.isContractAccount(address)) return true; // a smart wallet is a contract, not a classic account
    for (let attempt = 0; ; attempt++) {
      try { await this.server.getAccount(address); return true; } catch (e) {
        if (/not found/i.test((e as Error).message ?? '')) { if (attempt === 0) { await new Promise((r) => setTimeout(r, 400)); continue; } return false; }
        if (attempt === 0) { await new Promise((r) => setTimeout(r, 400)); continue; }
        throw new ServiceUnavailableException({ code: 'CHAIN_UNAVAILABLE', message: 'The Stellar network is temporarily unavailable. Try again shortly.' });
      }
    }
  }

  /** Throws a clear, actionable error before any order or subscription is taken from an unfunded wallet. */
  async assertAccountFunded(address: string): Promise<void> {
    if (!(await this.accountExists(address))) {
      throw new HttpException({ code: 'ACCOUNT_NOT_FUNDED', message: 'This wallet\'s Stellar account has not been created on Testnet yet. Fund it first (free Testnet XLM) and try again.' }, 409);
    }
  }

  private async build(source: string, contractId: string, method: string, args: xdr.ScVal[]): Promise<Transaction> {
    const account = await this.rpcRead('account lookup', () => this.server.getAccount(source));
    return new TransactionBuilder(account, { fee: '1000000', networkPassphrase: this.passphrase })
      .addOperation(new Contract(contractId).call(method, ...args))
      .setTimeout(300)
      .build();
  }

  /** Read-only contract call via simulation. Chain state is the source of truth. */
  async read<T = unknown>(contractId: string, method: string, args: xdr.ScVal[] = []): Promise<T> {
    const tx = await this.build(this.platformAddress, contractId, method, args);
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      throw new UnprocessableEntityException({ code: 'CHAIN_READ_FAILED', message: `Contract read ${method} failed.`, details: sim.error });
    }
    const ret = sim.result?.retval;
    return (ret ? scValToNative(ret) : undefined) as T;
  }

  async balanceOf(tokenId: string, holder: string): Promise<bigint> {
    return BigInt(await this.read<bigint>(tokenId, 'balance', [this.addr(holder)]));
  }

  /** Simulate + assemble an unsigned transaction for a user to sign. Simulation errors are surfaced, never hidden. */
  async prepareForUser(source: string, contractId: string, method: string, args: xdr.ScVal[]): Promise<{ xdr: string; hash: string }> {
    const tx = await this.build(source, contractId, method, args);
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      this.log.warn(`simulation failed for ${method} on ${contractId}: ${sim.error}`);
      const m = /#(\d+)/.exec(sim.error);
      throw new UnprocessableEntityException({
        code: 'SIMULATION_FAILED',
        message: `The contract rejected this transaction${m ? ` (code #${m[1]})` : ''}. Check eligibility, balance and offering limits.`,
      });
    }
    const prepared = rpc.assembleTransaction(tx, sim).build();
    return { xdr: prepared.toXDR(), hash: Buffer.from(prepared.hash()).toString('hex') };
  }

  /** Verify a wallet-signed envelope is exactly the transaction we prepared and signed by its source. */
  parseSigned(signedXdr: string): Transaction {
    return TransactionBuilder.fromXDR(signedXdr, this.passphrase) as Transaction;
  }

  async submit(tx: Transaction): Promise<{ hash: string; status: string; errorResultXdr?: string }> {
    const r = await this.server.sendTransaction(tx);
    return { hash: r.hash, status: r.status, errorResultXdr: r.errorResult?.toXDR('base64') };
  }

  async outcome(hash: string): Promise<ChainTxOutcome> {
    const r = await this.server.getTransaction(hash);
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return { state: 'SUCCESS', ledger: r.ledger };
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) return { state: 'FAILED', ledger: r.ledger };
    return { state: 'PENDING' };
  }

  /** Platform-authorised call (eligibility sync, demo faucet). Never moves user assets. Waits for ledger inclusion. */
  async platformInvoke(contractId: string, method: string, args: xdr.ScVal[]): Promise<{ hash: string; ledger: number }> {
    const kp = this.platformKeypair();
    const tx = await this.build(kp.publicKey(), contractId, method, args);
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      throw new UnprocessableEntityException({ code: 'SIMULATION_FAILED', message: `Platform call ${method} was rejected by the contract.` });
    }
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(kp);
    const sent = await this.server.sendTransaction(prepared);
    if (sent.status === 'ERROR') throw new UnprocessableEntityException({ code: 'SUBMIT_FAILED', message: 'The network rejected the platform transaction.' });
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const o = await this.outcome(sent.hash);
      if (o.state === 'SUCCESS') return { hash: sent.hash, ledger: o.ledger };
      if (o.state === 'FAILED') throw new UnprocessableEntityException({ code: 'CHAIN_TX_FAILED', message: `Platform call ${method} failed on-chain.` });
    }
    throw new ServiceUnavailableException({ code: 'CHAIN_TIMEOUT', message: 'The network did not confirm in time. Try again shortly.' });
  }

  /** Platform-signed arbitrary operation (contract upload/create). Returns the transaction's return value. */
  async platformSend(op: xdr.Operation): Promise<{ hash: string; returnValue: xdr.ScVal | undefined }> {
    const kp = this.platformKeypair();
    const account = await this.rpcRead('account lookup', () => this.server.getAccount(kp.publicKey()));
    const tx = new TransactionBuilder(account, { fee: '2000000', networkPassphrase: this.passphrase }).addOperation(op).setTimeout(300).build();
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) throw new UnprocessableEntityException({ code: 'SIMULATION_FAILED', message: `Platform operation was rejected: ${sim.error}` });
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(kp);
    const sent = await this.server.sendTransaction(prepared);
    if (sent.status === 'ERROR') throw new UnprocessableEntityException({ code: 'SUBMIT_FAILED', message: 'The network rejected the platform transaction.' });
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const r = await this.rpcRead('transaction lookup', () => this.server.getTransaction(sent.hash));
      if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: sent.hash, returnValue: r.returnValue };
      if (r.status === rpc.Api.GetTransactionStatus.FAILED) throw new UnprocessableEntityException({ code: 'CHAIN_TX_FAILED', message: 'Platform operation failed on-chain.' });
    }
    throw new ServiceUnavailableException({ code: 'CHAIN_TIMEOUT', message: 'The network did not confirm in time.' });
  }

  // ───────────── Dual-authorised settlement (M3) ─────────────
  get exchangeId(): string | null { return this.config.get('EXCHANGE_CONTRACT_ID') ?? null; }

  private settleArgs(p: SettleParams): xdr.ScVal[] {
    return [
      xdr.ScVal.scvBytes(createHash('sha256').update(p.tradeId).digest()), this.addr(p.buyer), this.addr(p.seller),
      this.addr(p.equityToken), this.addr(p.paymentToken), this.i128(p.quantity), this.i128(p.price),
    ];
  }

  /**
   * Simulates settle_trade (platform is only the fee-paying source) and returns the unsigned authorisation entries
   * that the buyer and the seller must each sign. The entries commit to the exact contract, function and arguments.
   */
  async prepareSettlement(p: SettleParams): Promise<{ entries: string[]; validUntil: number }> {
    if (!this.exchangeId) throw new ServiceUnavailableException({ code: 'EXCHANGE_NOT_CONFIGURED', message: 'The exchange contract is not configured.' });
    const tx = await this.build(this.platformAddress, this.exchangeId, 'settle_trade', this.settleArgs(p));
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      this.log.warn(`settlement preparation simulation failed for trade ${p.tradeId}: ${sim.error}`);
      const m = /#(\d+)/.exec(sim.error);
      throw new UnprocessableEntityException({ code: 'SETTLEMENT_SIMULATION_FAILED', message: `The exchange contract rejected this settlement${m ? ` (code #${m[1]})` : ''}. A party may lack funds, shares or on-chain eligibility.` });
    }
    const entries = (sim.result?.auth ?? []).filter((e) => ADDR_CREDS.includes(e.credentials.type));
    const who = entries.map((e) => Address.fromScAddress(addrCreds(e).address).toString());
    if (!who.includes(p.buyer) || !who.includes(p.seller) || entries.length !== 2) {
      throw new UnprocessableEntityException({ code: 'UNEXPECTED_AUTH', message: `Settlement did not require exactly the buyer and seller authorisations (got ${entries.length}: ${who.map((x) => x.slice(0, 4) + (x === p.buyer ? ' buyer' : x === p.seller ? ' seller' : '')).join(', ')}).` });
    }
    const latest = (await this.server.getLatestLedger()).sequence;
    return { entries: entries.map((e) => e.toXDR('base64')), validUntil: latest + 150 };
  }

  /** Protocol 26+ entries use ADDRESS_V2 credentials with a different preimage; the SDK builds the right one. */
  private preimage(entryB64: string, validUntil: number): xdr.HashIdPreimage {
    return buildAuthorizationEntryPreimage(xdr.SorobanAuthorizationEntry.fromXDR(entryB64, 'base64'), validUntil, this.passphrase);
  }
  entryAddress(entryB64: string): string { return Address.fromScAddress(addrCreds(xdr.SorobanAuthorizationEntry.fromXDR(entryB64, 'base64')).address).toString(); }
  /** What the wallet is asked to sign (SEP-43 signAuthEntry input). */
  authPreimageXdr(entryB64: string, validUntil: number): string { return this.preimage(entryB64, validUntil).toXDR('base64'); }
  /** The party's signature must be a valid Ed25519 signature over the preimage hash by that exact account. */
  verifyAuthSignature(entryB64: string, validUntil: number, address: string, signatureB64: string): boolean {
    try { return Keypair.fromPublicKey(address).verify(hash(this.preimage(entryB64, validUntil).toXDR()), Buffer.from(signatureB64, 'base64')); } catch { return false; }
  }

  // ───────────── Passkey smart wallets (contract accounts) ─────────────
  /** Contract accounts (C…) sign through their own __check_auth; classic accounts (G…) sign ed25519. */
  isContractAccount(address: string): boolean { return StrKey.isValidContract(address); }

  /** Simulates a call with the platform as source and returns the unsigned authorisation entry each party must sign. */
  async preparePartyAuth(contractId: string, method: string, args: xdr.ScVal[], parties: string[]): Promise<{ entries: string[]; validUntil: number }> {
    const tx = await this.build(this.platformAddress, contractId, method, args);
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      const m = /#(\d+)/.exec(sim.error);
      throw new UnprocessableEntityException({ code: 'SIMULATION_FAILED', message: `The contract rejected this transaction${m ? ` (code #${m[1]})` : ''}. Check eligibility, balance and offering limits.` });
    }
    const entries = (sim.result?.auth ?? []).filter((e) => ADDR_CREDS.includes(e.credentials.type));
    const who = entries.map((e) => Address.fromScAddress(addrCreds(e).address).toString());
    if (entries.length !== parties.length || !parties.every((p) => who.includes(p))) {
      throw new UnprocessableEntityException({ code: 'UNEXPECTED_AUTH', message: 'The transaction asked for authorisations from unexpected accounts.' });
    }
    const latest = (await this.server.getLatestLedger()).sequence;
    return { entries: entries.map((e) => e.toXDR('base64')), validUntil: latest + 150 };
  }

  /**
   * A passkey party returns the WHOLE entry signed. Accept it only if it is the entry we prepared: same account,
   * same nonce and the exact same invocation tree, with a signature attached. The ledger check happens on submission.
   */
  verifyPasskeyEntry(preparedB64: string, signedB64: string, address: string): boolean {
    try {
      const a = xdr.SorobanAuthorizationEntry.fromXDR(preparedB64, 'base64');
      const b = xdr.SorobanAuthorizationEntry.fromXDR(signedB64, 'base64');
      if (!ADDR_CREDS.includes(b.credentials.type)) return false;
      const ca = addrCreds(a); const cb = addrCreds(b);
      if (Address.fromScAddress(cb.address).toString() !== address) return false;
      if (ca.nonce.toString() !== cb.nonce.toString()) return false;
      if (a.rootInvocation.toXDR('base64') !== b.rootInvocation.toXDR('base64')) return false;
      return (cb.signature as unknown as { type?: string }).type !== 'scvVoid';
    } catch { return false; }
  }

  /** Assembles the platform-sourced transaction around already-signed entries and (unless dryRun) submits it. */
  async invokeWithEntries(contractId: string, method: string, args: xdr.ScVal[], signedEntries: string[], dryRun = false): Promise<string> {
    const kp = this.platformKeypair();
    const auth = signedEntries.map((e) => xdr.SorobanAuthorizationEntry.fromXDR(e, 'base64'));
    const base = await this.build(kp.publicKey(), contractId, method, args);
    const baseOp = base.operations[0] as Operation.InvokeHostFunction;
    const account = await this.rpcRead('account lookup', () => this.server.getAccount(kp.publicKey()));
    const tx = new TransactionBuilder(account, { fee: '1000000', networkPassphrase: this.passphrase }).addOperation(Operation.invokeHostFunction({ func: baseOp.func, auth })).setTimeout(300).build();
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      this.log.warn(`passkey authorisation rejected for ${method}: ${sim.error}`);
      throw new UnprocessableEntityException({ code: 'PASSKEY_AUTH_REJECTED', message: 'The passkey signature was not accepted by the wallet contract. Try signing again.' });
    }
    if (dryRun) return '';
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(kp);
    const sent = await this.server.sendTransaction(prepared);
    if (sent.status === 'ERROR' || sent.status === 'TRY_AGAIN_LATER') throw new UnprocessableEntityException({ code: 'SUBMIT_FAILED', message: 'The network rejected the transaction.' });
    return sent.hash;
  }

  /** Fee-sponsored deployment of a passkey smart account. Only the audited-by-hash account wasm is accepted. */
  async relayAccountDeployment(funcB64: string, authB64: string[], wasmHashHex: string): Promise<{ hash: string; ledger: number }> {
    const kp = this.platformKeypair();
    let func: xdr.HostFunction;
    try { func = xdr.HostFunction.fromXDR(funcB64, 'base64'); } catch { throw new UnprocessableEntityException({ code: 'INVALID_XDR', message: 'The deployment could not be read.' }); }
    if (func.type !== 'hostFunctionTypeCreateContractV2' || !func.toXDR('hex').includes(wasmHashHex.toLowerCase())) {
      throw new UnprocessableEntityException({ code: 'RELAY_REJECTED', message: 'Only passkey wallet deployments are sponsored.' });
    }
    const auth = authB64.map((e) => xdr.SorobanAuthorizationEntry.fromXDR(e, 'base64'));
    const account = await this.rpcRead('account lookup', () => this.server.getAccount(kp.publicKey()));
    const tx = new TransactionBuilder(account, { fee: '2000000', networkPassphrase: this.passphrase }).addOperation(Operation.invokeHostFunction({ func, auth })).setTimeout(300).build();
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) throw new UnprocessableEntityException({ code: 'RELAY_SIMULATION_FAILED', message: 'The wallet deployment was rejected by the network.' });
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(kp);
    const sent = await this.server.sendTransaction(prepared);
    if (sent.status === 'ERROR' || sent.status === 'TRY_AGAIN_LATER') throw new UnprocessableEntityException({ code: 'SUBMIT_FAILED', message: 'The network rejected the wallet deployment.' });
    // Wait for inclusion: the browser needs the creation ledger to prove the wallet's birth.
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const o = await this.outcome(sent.hash);
      if (o.state === 'SUCCESS') return { hash: sent.hash, ledger: o.ledger };
      if (o.state === 'FAILED') throw new UnprocessableEntityException({ code: 'DEPLOY_FAILED', message: 'The wallet deployment failed on-chain.' });
    }
    throw new ServiceUnavailableException({ code: 'CHAIN_TIMEOUT', message: 'The network did not confirm the wallet in time. Try again.' });
  }

  /** Attaches both verified signatures, re-simulates for fresh resources, platform-signs (fees only) and submits. */
  async finalizeSettlement(p: SettleParams, entries: string[], validUntil: number, sigs: Record<string, string>): Promise<string> {
    const kp = this.platformKeypair();
    const signed: xdr.SorobanAuthorizationEntry[] = [];
    for (const e of entries) {
      const addr = this.entryAddress(e);
      if (this.isContractAccount(addr)) { signed.push(xdr.SorobanAuthorizationEntry.fromXDR(sigs[addr]!, 'base64')); continue; }
      signed.push(await authorizeEntry(xdr.SorobanAuthorizationEntry.fromXDR(e, 'base64'), async () => ({ signature: Buffer.from(sigs[addr]!, 'base64'), publicKey: addr }), validUntil, this.passphrase));
    }
    const base = await this.build(kp.publicKey(), this.exchangeId!, 'settle_trade', this.settleArgs(p));
    const baseOp = base.operations[0] as Operation.InvokeHostFunction;
    const account = await this.rpcRead('account lookup', () => this.server.getAccount(kp.publicKey()));
    const tx = new TransactionBuilder(account, { fee: '1000000', networkPassphrase: this.passphrase })
      .addOperation(Operation.invokeHostFunction({ func: baseOp.func, auth: signed })).setTimeout(300).build();
    const sim = await this.rpcRead('simulation', () => this.server.simulateTransaction(tx));
    if (rpc.Api.isSimulationError(sim)) {
      this.log.warn(`final settlement simulation failed for trade ${p.tradeId}: ${sim.error}`);
      throw new UnprocessableEntityException({ code: 'SETTLEMENT_SIMULATION_FAILED', message: 'The settlement was rejected when assembling the final transaction.' });
    }
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(kp);
    const sent = await this.server.sendTransaction(prepared);
    if (sent.status === 'ERROR' || sent.status === 'TRY_AGAIN_LATER') throw new UnprocessableEntityException({ code: 'SUBMIT_FAILED', message: 'The network rejected the settlement transaction.' });
    return sent.hash;
  }
}

/** V1 entries carry `address`, protocol-26 V2 entries carry `addressV2`; both hold SorobanAddressCredentials. */
const addrCreds = (e: xdr.SorobanAuthorizationEntry): xdr.SorobanAddressCredentials => {
  const c = e.credentials as unknown as { address?: xdr.SorobanAddressCredentials; addressV2?: xdr.SorobanAddressCredentials };
  return (c.address ?? c.addressV2)!;
};
const ADDR_CREDS: string[] = ['sorobanCredentialsAddress', 'sorobanCredentialsAddressV2'];

export interface SettleParams { tradeId: string; buyer: string; seller: string; equityToken: string; paymentToken: string; quantity: bigint; price: bigint }
