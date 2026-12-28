import { SmartAccountKit, MemoryStorage } from 'smart-account-kit';
import { scValToNative, Keypair, Address, Contract, Operation, TransactionBuilder, rpc, nativeToScVal, authorizeEntry, xdr } from '@stellar/stellar-sdk';
const PASS = 'Test SDF Network ; September 2015';
const NATIVE = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const log = (m) => { (window.__log = window.__log || []).push(String(m)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = new rpc.Server('https://soroban-testnet.stellar.org');
const addr = (a) => new Address(a).toScVal();
const i128 = (v) => nativeToScVal(BigInt(v), { type: 'i128' });
const bool = (v) => xdr.ScVal.scvBool(v);

async function submit(tx, source) {
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error('simulation: ' + sim.error);
  const p = rpc.assembleTransaction(tx, sim).build(); p.sign(source);
  const sent = await server.sendTransaction(p);
  if (sent.status === 'ERROR') throw new Error('rejected ' + sent.errorResult?.toXDR('base64'));
  for (let i = 0; i < 60; i++) { await sleep(1500); const r = await server.getTransaction(sent.hash); if (r.status === 'SUCCESS') return { hash: sent.hash, ret: r.returnValue }; if (r.status === 'FAILED') throw new Error('failed on-chain ' + sent.hash); }
  throw new Error('timeout');
}
const mk = async (source, op) => new TransactionBuilder(await server.getAccount(source.publicKey()), { fee: '5000000', networkPassphrase: PASS }).addOperation(op).setTimeout(240).build();
const plain = async (source, id, fn, args) => { for (let i = 0; ; i++) { try { return await submit(await mk(source, new Contract(id).call(fn, ...args)), source); } catch (e) { if (i >= 3) throw e; log('retry ' + fn + ' ' + (e instanceof Error ? e.message : JSON.stringify(e)).slice(0, 120)); await sleep(3000); } } };

// Call a contract function whose require_auth parties are signed separately (passkey wallet and/or G keypairs).
const count = (inv) => 1 + (inv.subInvocations ?? []).reduce((n, x) => n + count(x), 0);
async function callAuth(source, id, fn, args, kit, walletId, gKeys) {
  log('callAuth ' + fn);
  const tx1 = await mk(source, new Contract(id).call(fn, ...args));
  const sim = await server.simulateTransaction(tx1);
  if (rpc.Api.isSimulationError(sim)) throw new Error('simulation: ' + sim.error);
  const latest = await server.getLatestLedger(); const until = latest.sequence + 200;
  const signed = [];
  for (const raw of sim.result.auth) {
    const e = typeof raw === 'string' ? xdr.SorobanAuthorizationEntry.fromXDR(raw, 'base64') : raw;
    const c = e.credentials; log('cred shape ' + JSON.stringify(c, (k, v) => typeof v === 'bigint' ? v.toString() : v).slice(0, 200));
    log('keys ' + Object.keys(c) + ' proto ' + Object.getOwnPropertyNames(Object.getPrototypeOf(c)).slice(0, 12) + ' ' + typeof c.toJSON);
    const body = c.addressV2 ?? c.address ?? c.address_v2; log('body keys ' + (body ? Object.keys(body) + ' addrType ' + typeof body.address + ' ' + body.address?.constructor?.name : 'none'));
    if (!body) { signed.push(e); continue; }
    const who = typeof body.address === 'string' ? body.address : Address.fromScAddress(body.address).toString();
    log('contexts ' + count(e.rootInvocation)); log('who ' + who.slice(0, 6) + ' wallet ' + walletId.slice(0, 6) + ' eq ' + (who === walletId));
    if (who === walletId) { const se = await kit.signAuthEntry(e, { expiration: until, contextRuleIds: Array(count(e.rootInvocation)).fill(0) }); signed.push(se); log('  passkey signed: ' + JSON.stringify(se.credentials, (k, v) => typeof v === 'bigint' ? v.toString() : v).slice(0, 700)); }
    else if (gKeys[who]) { signed.push(await authorizeEntry(e, gKeys[who], until, PASS)); log('  keypair signed auth for ' + who.slice(0, 8)); }
    else throw new Error('no signer for ' + who);
  }
  log('signed ' + signed.length + ' entries; resubmitting');
  const func = tx1.operations[0].func;
  const tx2 = await mk(source, Operation.invokeHostFunction({ func, auth: signed }));
  return submit(tx2, source);
}

window.test = async (signerSecret, d) => {
  const out = {};
  try {
    const admin = Keypair.fromSecret(signerSecret);
    const kit = new SmartAccountKit({ rpcUrl: 'https://soroban-testnet.stellar.org', networkPassphrase: PASS, accountWasmHash: 'c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1', webauthnVerifierAddress: 'CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F', deployerSecret: signerSecret, timeoutInSeconds: 180, storage: new MemoryStorage(), allowedOrigins: [location.origin] });
    const w = await kit.createWallet('Equora', 'investor', { autoSubmit: true });
    if (!w.submitResult?.success) throw new Error('wallet deploy failed');
    const wallet = w.contractId; out.wallet = wallet; log('passkey wallet ' + wallet);
    const seller = Keypair.random(); out.seller = seller.publicKey();
    const { ASTRA } = d.offerings; const dusd = d.paymentAsset.contractId; const ex = d.exchange.contractId;
    // Admin setup: eligibility for both parties, minter rights, balances
    await plain(admin, ASTRA.token, 'set_eligible', [addr(wallet), bool(true)]); log('wallet made eligible');
    await plain(admin, ASTRA.token, 'set_eligible', [addr(seller.publicKey()), bool(true)]);
    await plain(admin, dusd, 'mint', [addr(admin.publicKey()), addr(wallet), i128(10_000n * 10_000_000n)]); log('wallet funded with 10,000 DUSD');
    try { const t = await callAuth(admin, dusd, 'transfer', [addr(wallet), addr(admin.publicKey()), i128(10_000_000n)], kit, wallet, {}); log('ISOLATED transfer ok ' + t.hash); } catch (e) { log('ISOLATED transfer FAILED ' + (e.message || JSON.stringify(e))); }
    // 1. Primary subscription signed by the passkey
    const sub = await callAuth(admin, ASTRA.offering, 'subscribe', [addr(wallet), i128(10)], kit, wallet, {});
    out.subscribeHash = sub.hash; log('SUBSCRIBE ok ' + sub.hash);
    // 2. Secondary trade: seller (G key) sells 5 shares to the passkey wallet. Both sign.
    await plain(admin, ASTRA.token, 'set_minter', [addr(admin.publicKey()), bool(true)]);
    await plain(admin, ASTRA.token, 'mint', [addr(admin.publicKey()), addr(seller.publicKey()), i128(100)]); log('seller holds 100 ASTRA');
    const tradeId = xdr.ScVal.scvBytes(crypto.getRandomValues(new Uint8Array(32)));
    const price = 26n * 10_000_000n;
    for (let i = 0; i < 5; i++) { const r = await fetch('https://friendbot.stellar.org?addr=' + seller.publicKey()); if (r.ok) break; await sleep(3000); }
    log('seller account funded; seller is the transaction source so its authorisation is the transaction signature');
    const trade = await callAuth(seller, ex, 'settle_trade', [tradeId, addr(wallet), addr(seller.publicKey()), addr(ASTRA.token), addr(dusd), i128(5), i128(price)], kit, wallet, {});
    out.settleHash = trade.hash; log('SETTLE ok ' + trade.hash);
    const bal = async (t, who) => String(scValToNative((await server.simulateTransaction(await mk(admin, new Contract(t).call('balance', addr(who))))).result.retval));
    out.walletShares = await bal(ASTRA.token, wallet); out.sellerShares = await bal(ASTRA.token, seller.publicKey());
    out.sellerDusd = await bal(dusd, seller.publicKey()); out.walletDusd = await bal(dusd, wallet);
  } catch (e) { out.error = (e instanceof Error ? e.stack : JSON.stringify(e)).slice(0, 800); log('ERROR ' + out.error); }
  return out;
};
window.__ready = true;
