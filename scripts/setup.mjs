#!/usr/bin/env node
// One-command local setup for Equora. Usage: pnpm quickstart [--database-url <url>] [--force] [--no-start] [--yes]
// Checks tools, prepares a database, generates every secret, writes the env files, migrates, seeds, prints logins and starts the app.
// It never writes the platform signer key (that key is not in the repository) and never overwrites an env file without --force.
import { spawnSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const isWin = process.platform === 'win32';
const shell = isWin;

const say = (m = '') => console.log(m);
const step = (n, t) => say(`\n[${n}/6] ${t}`);
const ok = (m) => say(`  ok   ${m}`);
const warn = (m) => say(`  note ${m}`);
const die = (m) => { say(`\n  FAILED: ${m}\n`); process.exit(1); };
const run = (cmd, a, o = {}) => spawnSync(cmd, a, { cwd: root, shell, encoding: 'utf8', ...o });
const b64 = (n) => randomBytes(n).toString('base64url');

const PORT = 54329;
const DB_PW = 'equora_dev_pw';
const defaultUrl = `postgresql://equora:${DB_PW}@127.0.0.1:${PORT}/equora`;

const portOpen = (port, host = '127.0.0.1') => new Promise((res) => {
  const s = createConnection({ port, host });
  s.once('connect', () => { s.destroy(); res(true); });
  s.once('error', () => res(false));
  s.setTimeout(1500, () => { s.destroy(); res(false); });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

say('Equora setup\n============');

// 1. Prerequisites
step(1, 'Checking your machine');
const major = Number(process.versions.node.split('.')[0]);
if (major < 22) die(`Node 22 or newer is required (found ${process.versions.node}). Install it from https://nodejs.org`);
ok(`Node ${process.versions.node}`);
const pnpm = run('pnpm', ['--version']);
if (pnpm.status !== 0) die('pnpm is not installed. Run: corepack enable   (or: npm i -g pnpm)');
ok(`pnpm ${pnpm.stdout.trim()}`);

// Ports: the app needs two. If something else already holds them we choose free ones, or stop with a clear message.
const apiEnvPath = resolve(root, 'apps/api/.env');
const webEnvPath = resolve(root, 'apps/web/.env.local');
const isBusy = async (p) => (await portOpen(p)) || (await portOpen(p, '::1'));
const freePort = async (start, avoid = []) => {
  for (let p = start; p < start + 40; p++) if (!avoid.includes(p) && !(await isBusy(p))) return p;
  return die(`No free port found from ${start}. Close some programs and run this again.`);
};
const envKept = existsSync(apiEnvPath) && !flag('force');
let webPort = 3000; let apiPort = 4010;
if (envKept) {
  const prev = readFileSync(apiEnvPath, 'utf8');
  apiPort = Number(prev.match(/^PORT=(\d+)/m)?.[1] ?? 4010);
  webPort = Number(prev.match(/^CORS_ORIGINS=https?:\/\/localhost:(\d+)/m)?.[1] ?? 3000);
  const taken = [];
  for (const [p, who] of [[webPort, 'web app'], [apiPort, 'API']]) if (await isBusy(p)) taken.push([p, who]);
  if (taken.length && !flag('no-start')) {
    die(taken.map(([p, who]) => `Port ${p} (the ${who}) is already in use.`).join('\n  ') +
      '\n  Stop whatever is using it, or run  pnpm quickstart --force  to let the wizard pick free ports (your env files are backed up).');
  }
} else {
  webPort = await freePort(3000);
  apiPort = await freePort(4010, [webPort]);
}
if (webPort !== 3000 || apiPort !== 4010) warn(`default ports are busy, using web ${webPort} and API ${apiPort}`);
else ok('ports 3000 (web) and 4010 (API) are free');

// 2. Dependencies
step(2, 'Installing dependencies (a few minutes the first time)');
const inst = run('pnpm', ['install', '--frozen-lockfile'], { stdio: 'inherit' });
if (inst.status !== 0) die('pnpm install failed. Check your internet connection and run: pnpm install');
ok('dependencies installed');

const sh = run('pnpm', ['--filter', '@equora/shared', 'build'], { stdio: 'inherit' });
if (sh.status !== 0) die('Could not build the shared package.');
ok('shared package built');

// 3. Database
step(3, 'Preparing PostgreSQL');
let databaseUrl = opt('database-url');
if (databaseUrl) {
  ok('using the database you supplied');
} else if (await portOpen(PORT)) {
  databaseUrl = defaultUrl;
  ok(`a database is already listening on port ${PORT}, reusing it`);
} else {
  const docker = run('docker', ['info']);
  if (docker.status !== 0) {
    die(
      `No database found. Choose one:\n` +
      `    a) Start Docker Desktop, then run  pnpm quickstart  again\n` +
      `    b) Use your own PostgreSQL 15+ :  pnpm quickstart --database-url postgresql://user:pass@host:5432/dbname`,
    );
  }
  run('docker', ['rm', '-f', 'equora-db']);
  const started = run('docker', ['run', '-d', '--name', 'equora-db', '-p', `${PORT}:5432`, '-e', 'POSTGRES_USER=equora', '-e', `POSTGRES_PASSWORD=${DB_PW}`, '-e', 'POSTGRES_DB=equora', 'postgres:17']);
  if (started.status !== 0) die(`Docker could not start PostgreSQL:\n${started.stderr}`);
  say('  waiting for PostgreSQL to accept connections');
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++) { await sleep(1500); ready = run('docker', ['exec', 'equora-db', 'pg_isready', '-U', 'equora']).status === 0; }
  if (!ready) die('PostgreSQL did not become ready in time. Run: docker logs equora-db');
  await sleep(1500);
  run('docker', ['exec', 'equora-db', 'createdb', '-U', 'equora', 'equora_test']);
  databaseUrl = defaultUrl;
  ok('PostgreSQL 17 is running in Docker (container equora-db)');
}

// 4. Configuration
step(4, 'Writing configuration');
let deploymentsFile = resolve(root, 'contracts/deployments.testnet.json');
let signerSecret = '';
const envExists = existsSync(resolve(root, 'apps/api/.env')) && !flag('force');
if (!flag('no-chain') && !envExists) {
  say('  Chain mode: deploying your own demo contracts to Stellar Testnet (about 3 to 5 minutes, needs internet).');
  try {
    const { bootstrapChain } = await import('./chain-bootstrap.mjs');
    const r = await bootstrapChain({ log: say, fresh: flag('fresh-chain') });
    deploymentsFile = r.deploymentsFile; signerSecret = r.signerSecret;
    ok('own contracts deployed: faucet, allowlist and wallet-signed flows will work locally');
  } catch (e) {
    warn(`chain mode failed (${e.message}). Falling back to the shared public contracts. Rerun with --force to retry.`);
  }
} else if (!flag('no-chain')) warn('existing apps/api/.env kept, so chain mode is skipped (use --force to redo it)');
const dep = JSON.parse(readFileSync(deploymentsFile, 'utf8'));
const logins = resolve(root, 'logins.env');
let demoPassword;
const wipe = (p) => { if (existsSync(p)) copyFileSync(p, `${p}.bak`); };

if (existsSync(apiEnvPath) && !flag('force')) {
  warn('apps/api/.env already exists, keeping it (use --force to replace it, a .bak copy is kept)');
  const m = readFileSync(apiEnvPath, 'utf8').match(/^SEED_DEMO_PASSWORD=(.+)$/m);
  demoPassword = m?.[1]?.trim();
} else {
  wipe(apiEnvPath);
  demoPassword = `Eq-${b64(9)}`;
  const base = readFileSync(resolve(root, 'apps/api/.env.example'), 'utf8');
  const set = (txt, k, v) => (new RegExp(`^${k}=.*$`, 'm').test(txt) ? txt.replace(new RegExp(`^${k}=.*$`, 'm'), () => `${k}=${v}`) : `${txt}\n${k}=${v}\n`);
  let env = base;
  env = set(env, 'DATABASE_URL', databaseUrl);
  env = set(env, 'AUTH_SECRET', b64(48));
  env = set(env, 'SEED_DEMO_PASSWORD', demoPassword);
  env = set(env, 'PAYMENT_ASSET_ID', dep.paymentAsset.contractId);
  env = set(env, 'EXCHANGE_CONTRACT_ID', dep.exchange.contractId);
  env = set(env, 'PORT', String(apiPort));
  env = set(env, 'CORS_ORIGINS', `http://localhost:${webPort}`);
  env = set(env, 'AUTO_DEPLOY_OFFERINGS', signerSecret ? 'true' : 'false');
  if (signerSecret) {
    env = set(env, 'PLATFORM_SIGNER_SECRET', signerSecret);
    env = set(env, 'CONTRACTS_WASM_DIR', resolve(root, 'contracts/wasm'));
    env = set(env, 'DEPLOYMENTS_FILE', deploymentsFile);
  }
  writeFileSync(apiEnvPath, env);
  ok('apps/api/.env written (fresh AUTH_SECRET and demo password generated on this machine)');
}
if (existsSync(webEnvPath) && !flag('force')) warn('apps/web/.env.local already exists, keeping it');
else {
  wipe(webEnvPath);
  let w = readFileSync(resolve(root, 'apps/web/.env.example'), 'utf8');
  const setW = (k, v) => { w = new RegExp(`^${k}=.*$`, 'm').test(w) ? w.replace(new RegExp(`^${k}=.*$`, 'm'), () => `${k}=${v}`) : `${w}\n${k}=${v}\n`; };
  setW('NEXT_PUBLIC_API_URL', `http://localhost:${apiPort}/api/v1`);
  setW('NEXT_PUBLIC_SITE_URL', `http://localhost:${webPort}`);
  writeFileSync(webEnvPath, w);
  ok('apps/web/.env.local written');
}
if (!demoPassword) die('Could not find SEED_DEMO_PASSWORD in apps/api/.env. Add one (10+ characters) or rerun with --force.');

// 5. Schema and data
step(5, 'Creating tables and demo data');
const env = { ...process.env, DATABASE_URL: databaseUrl, ...(signerSecret ? { DEPLOYMENTS_FILE: deploymentsFile } : {}) };
const gen = run('pnpm', ['--filter', '@equora/api', 'prisma:generate'], { stdio: 'inherit', env });
if (gen.status !== 0) die('Could not generate the database client.');
const mig = run('pnpm', ['--filter', '@equora/api', 'prisma:deploy'], { stdio: 'inherit', env });
if (mig.status !== 0) die('Migrations failed. Check that DATABASE_URL in apps/api/.env is reachable.');
ok('tables created');
const seed = run('pnpm', ['--filter', '@equora/api', 'prisma:seed'], { stdio: 'inherit', env });
if (seed.status !== 0) die('Seeding failed. See the output above.');
ok('demo accounts, companies and offerings created');

// 6. Hand over
step(6, 'Ready');
const accounts = [
  ['Admin', 'admin@equora.demo', '/admin'],
  ['Issuer (Astra Robotics)', 'issuer@astra-robotics.demo', '/issuer'],
  ['Investor A', 'investor.a@equora.demo', '/'],
  ['Investor B', 'investor.b@equora.demo', '/'],
];
writeFileSync(logins, `# Generated by pnpm quickstart. Local demo logins. Never commit this file.\n${accounts.map(([r, e]) => `${r}: ${e} / ${demoPassword}`).join('\n')}\n`);
say('\n  Demo logins (also saved to logins.env, which git ignores)');
for (const [r, e] of accounts) say(`    ${r.padEnd(24)} ${e.padEnd(30)} ${demoPassword}`);
say(`\n  App   http://localhost:${webPort}\n  API   http://localhost:${apiPort}/api/docs`);
say(signerSecret ? '\n  Chain mode is on: the faucet, eligibility sync and wallet-signed trades use contracts only you control.\n' : '\n  Chain mode is off: for wallet-signed steps use the live demo: https://equora-puce-six.vercel.app\n');

if (flag('no-start')) { say(webPort === 3000 && apiPort === 4010
    ? '  Start it any time with: pnpm dev\n'
    : `  Ports 3000 and 4010 were busy, so this setup uses ${webPort} (web) and ${apiPort} (API).\n  Start it any time with: pnpm quickstart   (it keeps your settings and reuses these ports)\n`); process.exit(0); }
say('  Starting Equora (Ctrl+C to stop)...\n');
if (webPort === 3000 && apiPort === 4010) {
  const dev = spawn('pnpm', ['dev'], { cwd: root, shell, stdio: 'inherit' });
  dev.on('exit', (c) => process.exit(c ?? 0));
} else {
  // Custom ports: start the three dev processes ourselves so each gets its own PORT.
  const start = (filter, extra = {}) => spawn('pnpm', ['--filter', filter, 'dev'], { cwd: root, shell, stdio: 'inherit', env: { ...process.env, ...extra } });
  const procs = [start('@equora/shared'), start('@equora/api', { PORT: String(apiPort) }), spawn('pnpm', ['--filter', '@equora/web', 'exec', 'next', 'dev', '-p', String(webPort)], { cwd: root, shell, stdio: 'inherit' }), start('@equora/worker', { PORT: String(apiPort) })];
  for (const p of procs) p.on('exit', (c) => { for (const q of procs) q.kill(); process.exit(c ?? 0); });
}
