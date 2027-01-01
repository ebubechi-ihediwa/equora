// Self-contained chain mode: creates a fresh Friendbot-funded Testnet signer and deploys Equora's own contracts
// (DUSD, exchange and the five demo offerings) from the prebuilt wasm in contracts/wasm. No shared key is needed.
// Usage: node scripts/chain-bootstrap.mjs   Prints nothing secret. Writes .chain/deployments.local.json and .chain/signer.json (git-ignored).
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sdk = createRequire(resolve(root, 'apps/api/package.json'))('@stellar/stellar-sdk');
const { Keypair, Address, Operation, TransactionBuilder, rpc, nativeToScVal, scValToNative, xdr, Contract } = sdk;
const RPC = process.env.STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org';
const PASS = 'Test SDF Network ; September 2015';
const U = 10_000_000n;
// Must match apps/api/prisma/seed.ts
export const OFFERINGS = [
  { ticker: 'ASTRA', name: 'Astra Robotics Common (demo)', price: 25n * U, total: 100_000n, min: 10n, max: 5_000n },
  { ticker: 'NOVA', name: 'Nova Infrastructure Common (demo)', price: 40n * U, total: 50_000n, min: 5n, max: 2_500n },
  { ticker: 'VERT', name: 'Vertex AI Common (demo)', price: 15n * U, total: 200_000n, min: 20n, max: 10_000n },
  { ticker: 'DGOLD', name: 'Demo Gold Gram (demo)', price: 100n * U, total: 100_000n, min: 1n, max: 10_000n },
  // A supporter-token project: its treasury is its own payout account, not the platform wallet.
  { ticker: 'TKITX', name: 'Stellar Toolkit Supporter Token (demo)', price: 2n * U, total: 5_000n, min: 1n, max: 500n, project: true },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function retry(label, fn, tries = 6) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tries) throw new Error(`${label}: ${e.message ?? e}`);
      await sleep(2000 * i);
    }
  }
}

export async function bootstrapChain({ log = console.log, dir = resolve(root, '.chain'), fresh = false } = {}) {
  const outFile = resolve(dir, 'deployments.local.json');
  const keyFile = resolve(dir, 'signer.json');
  mkdirSync(dir, { recursive: true });
  if (!fresh && existsSync(outFile) && existsSync(keyFile)) {
    log('  reusing contracts from a previous run (.chain/). Use --fresh-chain to deploy new ones');
    return { deploymentsFile: outFile, signerSecret: JSON.parse(readFileSync(keyFile, 'utf8')).secret };
  }
  const server = new rpc.Server(RPC);
  const kp = Keypair.random();
  const me = kp.publicKey();
  writeFileSync(keyFile, JSON.stringify({ publicKey: me, secret: kp.secret() }));
  log(`  new Testnet signer ${me}`);
  await retry('friendbot', async () => {
    const r = await fetch(`https://friendbot.stellar.org?addr=${me}`);
    if (!r.ok && r.status !== 400) throw new Error(`HTTP ${r.status}`);
    await retry('funding check', () => server.getAccount(me), 8);
  });
  log('  signer funded by Friendbot');

  const send = (op) => retry('transaction', async () => {
    const account = await server.getAccount(me);
    const tx = new TransactionBuilder(account, { fee: '2000000', networkPassphrase: PASS }).addOperation(op).setTimeout(300).build();
    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) throw new Error(`simulation failed: ${sim.error}`);
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(kp);
    const sent = await server.sendTransaction(prepared);
    if (sent.status === 'ERROR') throw new Error('network rejected the transaction');
    for (let i = 0; i < 40; i++) {
      await sleep(1500);
      const r = await server.getTransaction(sent.hash);
      if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return r.returnValue;
      if (r.status === rpc.Api.GetTransactionStatus.FAILED) throw new Error('transaction failed on-chain');
    }
    throw new Error('timed out waiting for confirmation');
  }, 3);
  const invoke = (id, fn, args) => send(new Contract(id).call(fn, ...args));
  const hashes = {};
  const create = async (name) => {
    if (!hashes[name]) hashes[name] = Buffer.from(scValToNative(await send(Operation.uploadContractWasm({ wasm: readFileSync(resolve(root, 'contracts/wasm', `${name}.wasm`)) }))));
    return Address.fromScVal(await send(Operation.createCustomContract({ address: new Address(me), wasmHash: hashes[name], salt: randomBytes(32) }))).toString();
  };
  const addr = (a) => new Address(a).toScVal();
  const str = (v) => nativeToScVal(v, { type: 'string' });
  const u32 = (v) => nativeToScVal(v, { type: 'u32' });
  const bool = (v) => xdr.ScVal.scvBool(v);
  const i128 = (v) => nativeToScVal(v, { type: 'i128' });

  log('  [1/3] DUSD demo dollar');
  const dusd = await create('equity_token');
  await invoke(dusd, 'initialize', [addr(me), str('Demo Dollar'), str('DUSD'), u32(7), bool(false)]);
  await invoke(dusd, 'set_minter', [addr(me), bool(true)]);
  log('  [2/3] exchange');
  const exchange = await create('exchange');
  const offerings = {};
  let n = 0;
  for (const o of OFFERINGS) {
    log(`  [3/3] ${o.ticker} (${++n}/${OFFERINGS.length})`);
    const payout = o.project ? Keypair.random().publicKey() : null; // public key only: the demo never spends from it
    const token = await create('equity_token');
    await invoke(token, 'initialize', [addr(me), str(o.name), str(o.ticker), u32(0), bool(true)]);
    const offering = await create('offering');
    const cfg = xdr.ScVal.scvMap([
      ['admin', addr(me)], ['equity_token', addr(token)], ['max_shares_per_investor', i128(o.max)], ['min_shares', i128(o.min)],
      ['payment_token', addr(dusd)], ['price_per_share', i128(o.price)], ['total_shares', i128(o.total)], ['treasury', addr(payout ?? me)],
    ].map(([k, v]) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(k), val: v })));
    await invoke(offering, 'initialize', [cfg]);
    await invoke(token, 'set_minter', [addr(offering), bool(true)]);
    await invoke(token, 'set_eligible', [addr(me), bool(true)]);
    await invoke(offering, 'set_open', [bool(true)]);
    offerings[o.ticker] = payout ? { token, offering, payout } : { token, offering };
  }
  const dep = { network: 'TESTNET', note: 'Generated by pnpm quickstart for this machine. Demo contracts, no value.', paymentAsset: { code: 'DUSD', contractId: dusd }, offerings, exchange: { contractId: exchange } };
  writeFileSync(outFile, JSON.stringify(dep, null, 2));
  log('  all contracts deployed');
  return { deploymentsFile: outFile, signerSecret: kp.secret() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  bootstrapChain({ fresh: process.argv.includes('--fresh-chain') }).then((r) => console.log('done:', r.deploymentsFile)).catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
}
