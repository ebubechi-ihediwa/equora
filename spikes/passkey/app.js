const _f = window.fetch.bind(window); window.fetch = async (u, o) => { const r = await _f(u, o); try { if (o?.body && String(o.body).includes('sendTransaction')) { const t = await r.clone().text(); (window.__log = window.__log || []).push('SEND ' + t.slice(0, 700)); } } catch {} return r; };
import { SmartAccountKit, MemoryStorage } from 'smart-account-kit';
import { Keypair } from '@stellar/stellar-sdk';
const log = (m) => { window.__log = (window.__log || []); window.__log.push(String(m)); };
window.run = async (deployerSecret) => {
  try {
    const kit = new SmartAccountKit({
      rpcUrl: 'https://soroban-testnet.stellar.org',
      networkPassphrase: 'Test SDF Network ; September 2015',
      accountWasmHash: 'c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1',
      webauthnVerifierAddress: 'CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F',
      deployerSecret,
      timeoutInSeconds: 180,
      storage: new MemoryStorage(),
      allowedOrigins: [location.origin],
    });
    window.__kit = kit;
    log('creating passkey wallet');
    const r = await kit.createWallet('Equora spike', 'spike@example.com', { autoSubmit: true, autoFund: true, nativeTokenContract: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC' });
    log('createWallet ' + JSON.stringify(r, (k, v) => typeof v === 'bigint' ? v.toString() : (typeof v === 'string' && v.length > 90 ? v.slice(0, 40) + '...' : v)).slice(0, 900));
    window.__res = r; log('submitResult ' + (r.submitResult?.error ? r.submitResult.error.message + ' | cause: ' + (r.submitResult.error.cause?.message ?? r.submitResult.error.cause) : 'ok ' + r.submitResult?.hash) + ' fund ' + String(JSON.stringify(r.fundResult)).slice(0, 300) + ' relayerPayload ' + !!r.relayerPayload);
    return r.contractId;
  } catch (e) { log('ERROR ' + (e?.stack || e)); return null; }
};
window.xfer = async (to, amount) => {
  try {
    const native = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
    await new Promise((s) => setTimeout(s, 8000));
    try { const c = await window.__kit.connectWallet({ prompt: true }); log('connect ' + JSON.stringify(c, (k, v) => typeof v === 'bigint' ? v.toString() : v).slice(0, 200)); } catch (e) { log('connect error ' + e); }
    log('signing transfer with the passkey');
    const res = await window.__kit.transfer(native, to, amount);
    log('transfer ' + JSON.stringify(res, (k, v) => typeof v === 'bigint' ? v.toString() : v).slice(0, 400));
    return res.success ? res.hash : null;
  } catch (e) { log('ERROR ' + (e?.stack || e)); return null; }
};
window.__ready = true;
