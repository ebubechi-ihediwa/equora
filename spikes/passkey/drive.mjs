import puppeteer from 'puppeteer-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { Keypair } from '@stellar/stellar-sdk';
const srv = createServer((q, r) => { const f = q.url.includes('bundle') ? 'bundle.js' : 'index.html'; r.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'text/html'); r.end(readFileSync(f)); }).listen(5199);
const kp = Keypair.random();
for (let i = 0; i < 6; i++) { const r = await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`).catch(() => null); if (r?.ok) break; await new Promise((s) => setTimeout(s, 3000)); }
console.log('deployer funded', kp.publicKey());
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
p.on('console', (m) => { const t = m.text(); if (!t.includes('Download')) console.log('  [page]', t.slice(0, 200)); });
p.on('pageerror', (e) => console.log('  [pageerror]', String(e).slice(0, 300)));
const cdp = await p.createCDPSession();
await cdp.send('WebAuthn.enable');
await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
await p.goto('http://localhost:5199/');
await p.waitForFunction('window.__ready');
const id = await p.evaluate((s) => window.run(s), kp.secret());
console.log('smart wallet:', id);
console.log((await p.evaluate(() => window.__log)).join('\n'));
if (id) {
  const to = Keypair.random().publicKey();
  const hash = await p.evaluate((t) => window.xfer(t, 1), to);
  console.log('transfer hash:', hash);
  console.log((await p.evaluate(() => window.__log)).slice(-3).join('\n'));
}
await b.close(); srv.close();
