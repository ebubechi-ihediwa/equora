#!/usr/bin/env node
/**
 * Scores Equora against the Stellar Hacks: Full Orbit judging criteria (see rubric.mjs).
 *   node scripts/hackathon-score/run.mjs            static + live checks (fast)
 *   node scripts/hackathon-score/run.mjs --tests    also run tsc, eslint and the unit tests (slow)
 *   node scripts/hackathon-score/run.mjs --write    also write docs/HACKATHON-SCORE.md
 *   node scripts/hackathon-score/run.mjs --json     machine-readable output
 *
 * This is an evidence audit, not a judge. It rewards things a script can see (a deployed contract, a passing test, a
 * documented roadmap). Innovation and market fit are proxies: a human panel will weigh quality, not just presence.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAMES, QUESTIONS, WEIGHTS, WINDOW } from './rubric.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = new Set(process.argv.slice(2));
const WEB = process.env.WEB_URL ?? 'https://equora-puce-six.vercel.app';
const API = (process.env.API_URL ?? 'https://api-production-6788e416.up.railway.app/api/v1').replace(/\/$/, '');
const REPO = process.env.GITHUB_REPO ?? 'ebubechi-ihediwa/equora';

// ── helpers ─────────────────────────────────────────────────────────────────────────────────────
const p = (...s) => join(ROOT, ...s);
const has = (...s) => existsSync(p(...s));
const read = (...s) => (has(...s) ? readFileSync(p(...s), 'utf8') : '');
const SKIP = new Set(['node_modules', '.next', 'dist', 'target', '.git', '.turbo', 'generated', '.devdb', '.vercel']);
function walk(dir, out = []) { if (!existsSync(dir)) return out; for (const n of readdirSync(dir)) { if (SKIP.has(n)) continue; const f = join(dir, n); const s = statSync(f); if (s.isDirectory()) walk(f, out); else out.push(f); } return out; }
const files = [...walk(p('apps')), ...walk(p('contracts')), ...walk(p('docs')), ...walk(p('packages'))];
const grepAny = (re, glob = /\.(ts|tsx|rs|md|json)$/) => files.find((f) => glob.test(f) && re.test(readFileSync(f, 'utf8')));
const rel = (f) => (f ? relative(ROOT, f).replaceAll('\\', '/') : '');
const readme = read('README.md');
const docsText = files.filter((f) => f.endsWith('.md')).map((f) => readFileSync(f, 'utf8')).join('\n') + '\n' + readme;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, tries = 3) { for (let i = 0; i < tries; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); return { status: r.status, text: await r.text() }; } catch { await sleep(1500); } } return { status: 0, text: '' }; }
const sh = (cmd) => { const r = spawnSync(cmd, { cwd: ROOT, shell: true, encoding: 'utf8', timeout: 900000 }); return { ok: r.status === 0, out: `${r.stdout}${r.stderr}` }; };

// ── live facts, fetched once ────────────────────────────────────────────────────────────────────
const live = {};
if (!args.has('--offline')) {
  live.web = await get(`${WEB}/`);
  live.ready = await get(`${API}/health/ready`);
  live.offerings = await get(`${API}/offerings?pageSize=100`);
  live.markets = await get(`${API}/markets`);
  live.repo = await get(`https://api.github.com/repos/${REPO}`);
}
const json = (r) => { try { return JSON.parse(r?.text ?? '')?.data; } catch { return null; } };
const offerings = json(live.offerings)?.items ?? [];
const markets = json(live.markets)?.items ?? json(live.markets) ?? [];

// contract ids from the deployments file, checked on Testnet
const dep = has('contracts', 'deployments.testnet.json') ? JSON.parse(read('contracts', 'deployments.testnet.json')) : {};
const ids = []; (function collect(o) { if (typeof o === 'string') { if (/^C[A-Z2-7]{55}$/.test(o)) ids.push(o); } else if (o && typeof o === 'object') Object.values(o).forEach(collect); })(dep);
let contractsFound = 0;
if (!args.has('--offline') && ids.length) {
  try {
    const sdk = createRequire(p('apps', 'api', 'package.json'))('@stellar/stellar-sdk');
    const server = new sdk.rpc.Server(process.env.STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org');
    for (const id of ids) { for (let i = 0; i < 3; i++) { try { const r = await server.getLedgerEntries(new sdk.Contract(id).getFootprint()); if (r.entries?.length) contractsFound++; break; } catch { await sleep(1500); } } }
  } catch { /* leave at 0 */ }
}

// optional slow checks
const slow = {};
if (args.has('--tests')) {
  slow.tscWeb = sh('pnpm --filter @equora/web exec tsc --noEmit'); slow.tscApi = sh('pnpm --filter @equora/api exec tsc --noEmit');
  slow.lint = sh('pnpm --filter @equora/web exec eslint features components app lib && pnpm --filter @equora/api exec eslint src');
  slow.build = sh('pnpm build'); slow.testWeb = sh('pnpm --filter @equora/web run test'); slow.testApi = sh('pnpm --filter @equora/api exec vitest run src');
}

// ── the checks: [criterion, points, label, result, evidence, how to earn it] ─────────────────────
// result: true, false, a number 0..1 (partial), or null (not measured this run)
const checks = [];
const add = (c, pts, label, result, evidence = '', fix = '') => checks.push({ c, pts, label, result, evidence, fix });
const onlineOnly = (v) => (args.has('--offline') ? null : v);
const testFiles = files.filter((f) => /\.(spec|test)\.tsx?$/.test(f) || /e2e-spec\.ts$/.test(f));

// Working product (30): "Does it build, run and do what your README says?"
add('product', 3, 'Web app is live', onlineOnly(live.web?.status === 200), `${WEB} → ${live.web?.status ?? 'n/a'}`, 'Deploy the web app and keep it up.');
add('product', 3, 'API is live and healthy (database and RPC up)', onlineOnly(live.ready?.status === 200 && /"database":"up"/.test(live.ready.text)), `${API}/health/ready → ${live.ready?.status ?? 'n/a'}`, 'Deploy the API and check /health/ready.');
add('product', 5, 'Contracts exist on Stellar Testnet (judges can verify)', onlineOnly(ids.length ? contractsFound / ids.length : false), `${contractsFound}/${ids.length} contract IDs found on the ledger`, 'Deploy the contracts and list the IDs in contracts/deployments.testnet.json.');
const sold = offerings.filter((o) => { try { return BigInt(o.availableShares) < BigInt(o.totalShares); } catch { return false; } }).length;
add('product', 2, 'Real subscriptions on at least 3 live offerings', onlineOnly(Math.min(1, sold / 3)), `${sold} offerings with confirmed subscriptions`, 'Subscribe to more offerings on the live site so judges see activity.');
const traded = (Array.isArray(markets) ? markets : []).filter((m) => m.lastTradePrice || m.trades24h > 0).length;
add('product', 2, 'Secondary-market trades settled on-chain', onlineOnly(traded > 0), `${traded} markets with a settled trade`, 'Settle at least one trade on the live site.');
// A judge clones the repo and follows the README, so the README must name a start command that exists.
const rootScripts = JSON.parse(read('package.json') || '{}').scripts ?? {};
const pkgDir = { '@equora/api': 'api', '@equora/web': 'web', '@equora/worker': 'worker', '@equora/shared': '../packages/shared' };
const scriptsOf = (name) => (name ? JSON.parse(read('apps', pkgDir[name] ?? '', 'package.json') || read(pkgDir[name]?.replace('../', '') ?? '', 'package.json') || '{}').scripts ?? {} : rootScripts);
const fenced = [...readme.matchAll(/```(?:bash|sh)?\n([\s\S]*?)```/g)].flatMap((m) => m[1].split('\n')).concat([...readme.matchAll(/`(pnpm [^`]+)`/g)].map((m) => m[1]));
const cmds = fenced.map((l) => l.trim().replace(/\s+#.*$/, '')).filter((l) => /^pnpm\s/.test(l)).map((l) => { const m = l.match(/^pnpm\s+(?:--filter\s+(\S+)\s+)?(?:run\s+)?([\w:-]+)/); return m ? { filter: m[1], name: m[2] } : null; }).filter((c) => c && !['install', 'add', 'exec', 'dlx', 'i'].includes(c.name));
const missing = cmds.filter((c) => { try { return !(c.name in scriptsOf(c.filter)); } catch { return true; } });
const startOk = /^#{1,4}\s.*how to run/im.test(readme) && 'dev' in rootScripts && /pnpm dev/.test(readme);
add('product', 4, 'README has a "How to run" section with the one start command, and it exists', startOk, startOk ? 'pnpm dev' : 'no "How to run" heading or no start command', 'Add a "How to run" section with the setup steps, env vars and the single command that starts the demo.');
add('product', 3, 'Every pnpm command in the README exists', cmds.length ? 1 - missing.length / cmds.length : false, `${cmds.length - missing.length}/${cmds.length} commands resolve${missing.length ? ' (missing: ' + missing.map((c) => c.name).join(', ') + ')' : ''}`, 'Fix or remove README commands that do not exist.');
const links = [...readme.matchAll(/\]\(([^)#\s][^)]*)\)/g)].map((m) => decodeURIComponent(m[1].split('#')[0])).filter((l) => l && !/^(https?:|mailto:)/.test(l));
const dead = links.filter((l) => !existsSync(p(l)));
add('product', 2, 'README links to files that exist', links.length ? 1 - dead.length / links.length : true, dead.length ? `dead: ${dead.join(', ')}` : `${links.length} links resolve`, 'Fix dead README links.');
add('product', 3, 'The project builds (pnpm build)', args.has('--tests') ? slow.build?.ok : null, args.has('--tests') ? '' : 'run with --tests', 'Make pnpm build pass from a clean clone.');
const e2e = testFiles.filter((f) => /e2e-spec/.test(f)).length;
add('product', 1, 'End-to-end tests against real Testnet', e2e >= 3, `${e2e} e2e spec files`, 'Add e2e specs for the main journeys.');
add('product', 1, 'Wallet connection (Stellar Wallets Kit)', Boolean(grepAny(/stellar-wallets-kit/, /package\.json$/)), rel(grepAny(/stellar-wallets-kit/, /package\.json$/)), 'Add wallet connection.');
add('product', 1, 'Demo guide for judges', has('docs', 'DEMO.md') && read('docs', 'DEMO.md').length > 800, 'docs/DEMO.md', 'Write docs/DEMO.md with a click-by-click script.');

// Innovation (25)
const feat = (pts, label, re, glob, fix) => { const f = grepAny(re, glob); add('innovation', pts, label, Boolean(f), rel(f), fix); };
feat(6, 'Atomic, dual-signed secondary-market settlement contract', /fn\s+settle/, /contracts[\\/]exchange.*\.rs$/, 'Add an exchange contract that settles both legs atomically.');
feat(4, 'On-chain compliance allowlist (eligibility enforced in the token)', /set_eligible/, /contracts.*\.rs$/, 'Enforce eligibility inside the token contract.');
feat(4, 'Oracle-anchored price bands (SEP-40 reference prices)', /lastprice/, /\.ts$/, 'Anchor order prices to an oracle.');
feat(4, 'Automatic contract deployment when an admin approves an offering', /deployAndActivate/, /\.ts$/, 'Deploy contracts automatically on approval.');
feat(3, 'Chain event indexer keeps holdings in sync', /getEvents|queryEvents/, /\.ts$/, 'Index contract events into the database.');
feat(2, 'Non-custodial: users sign their own transactions', /signedXdr/, /\.ts$/, 'Send unsigned XDR to the user wallet.');
feat(2, 'Web push notifications', /web-push|PushSubscription/, /\.(ts|json)$/, 'Add push notifications.');

// Market fit (25)
const roles = ['(investor)', 'issuer', 'admin'].filter((d) => has('apps', 'web', 'app', d));
add('market', 5, 'Separate apps for investors, issuers and admins', roles.length / 3, roles.join(', '), 'Add the missing role app.');
add('market', 3, 'Guided onboarding (walkthrough tours and wizards)', Boolean(grepAny(/driver\.js|useWizardTour|useAdminTour/, /\.tsx?$/)), '', 'Add guided onboarding.');
const readmeHas = (re) => re.test(readme);
add('market', 4, 'README states the problem, the users and the value', readmeHas(/problem/i) && readmeHas(/investor/i) && readmeHas(/issuer/i), 'README.md', 'Open the README with: the problem, who it is for, and why Equora.');
add('market', 3, 'Risk and compliance disclosures shown to users', Boolean(grepAny(/Demo only\. Equity tokens|not (a )?(legally|regulated)|has not been independently audited/i, /\.(tsx?|md)$/)), '', 'Show clear disclosures.');
add('market', 3, 'Public landing page with SEO and share previews', has('apps', 'web', 'app', 'opengraph-image.tsx') && has('apps', 'web', 'app', 'sitemap.ts'), 'opengraph-image, sitemap', 'Add metadata and share images.');
add('market', 2, 'Real-world asset angle (RWA catalogue)', has('apps', 'web', 'app', '(investor)', 'real-assets'), 'app/(investor)/real-assets', 'Add a real-assets view.');
add('market', 2, 'Roadmap or next steps documented', /roadmap|next steps|what's next/i.test(readme) || has('docs', 'ROADMAP.md'), '', 'Add a Roadmap section to the README.');
add('market', 3, 'Business model documented (a section on fees, revenue or who pays)', /^#{1,4}\s.*(business model|revenue model|how .*makes? money|monetis|monetiz|pricing and fees)/im.test(readme + '\n' + read('docs', 'BUSINESS-MODEL.md')), 'README or docs/BUSINESS-MODEL.md', 'Add a Business model section: who pays (issuer listing fee, trading fee) and how much.');

// Code quality (20)
const ran = args.has('--tests');
add('quality', 4, 'TypeScript compiles cleanly (web and API)', ran ? slow.tscWeb.ok && slow.tscApi.ok : null, ran ? '' : 'run with --tests', 'Fix type errors.');
add('quality', 3, 'Lint passes', ran ? slow.lint.ok : null, ran ? '' : 'run with --tests', 'Fix lint errors.');
add('quality', 4, 'Unit tests pass', ran ? slow.testWeb.ok && slow.testApi.ok : null, ran ? '' : 'run with --tests', 'Fix failing tests.');
add('quality', 2, 'Broad test suite (20+ test files)', Math.min(1, testFiles.length / 20), `${testFiles.length} test files`, 'Add tests.');
add('quality', 2, 'Continuous integration workflow', has('.github', 'workflows'), '.github/workflows', 'Add a GitHub Actions workflow that runs typecheck, lint and tests.');
add('quality', 2, 'README covers setup, environment, architecture and tests', ['install|setup|getting started', 'env|environment', 'architecture|structure', 'test'].filter((w) => new RegExp(w, 'i').test(readme)).length / 4, 'README.md', 'Cover the four topics in the README.');
const tracked = sh('git ls-files').out.split('\n').filter(Boolean);
const leaks = tracked.filter((f) => /\.(ts|tsx|json|md|env|example|sh|ps1|yml|yaml|rs|toml|mjs|cjs)$/.test(f) && !/lock/.test(f) && existsSync(p(f)) && /\bS[A-Z2-7]{55}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(readFileSync(p(f), 'utf8')));
add('quality', 3, 'No secrets committed (Stellar seeds, private keys)', leaks.length === 0, leaks.length ? `FOUND in ${leaks.join(', ')}` : `${tracked.length} tracked files clean`, 'Remove the secret and rotate it.');

// ── submission gate: pass/fail, must all hold to be eligible ────────────────────────────────────
const gate = [];
const g = (label, ok, note = '') => gate.push({ label, ok, note });
g('Public source repository', onlineOnly(live.repo?.status === 200 && !JSON.parse(live.repo.text || '{}').private), live.repo?.status === 404 ? `github.com/${REPO} is PRIVATE or missing (anonymous access gets 404): make it public before submitting` : `github.com/${REPO}`);
g('README present', readme.length > 500);
g('Runs on Stellar testnet or mainnet, with contract IDs or transaction hashes', ids.length > 0 && /C[A-Z2-7]{55}|tx(\s|-)?hash/i.test(docsText), `${ids.length} contract IDs`);
g('Run instructions: a "How to run" section (README or AGENTS.md) with setup, env vars and the one start command', /^#{1,4}\s.*how to run/im.test(readme + '\n' + read('AGENTS.md')) && /environment|env/i.test(readme) && /pnpm dev/.test(readme), 'heading "How to run", env vars, and `pnpm dev`');
g('README says what it does, who it is for and how to run it', /who it is for/i.test(readme) && /how to run/i.test(readme) && readme.length > 1500, '');
g('Unfinished or mocked parts are disclosed honestly', /known limitations/i.test(readme) && /demo only|testnet/i.test(readme), 'Known limitations + demo-only notice');
g('No secrets in the repo (env vars documented, values not committed)', !leaks.length, leaks.length ? leaks.join(', ') : '');
g('Live link in the README (optional but helps judges)', /https?:\/\/[^\s)]*(vercel\.app|railway\.app)/.test(readme));
const dates = sh('git log --format=%ad --date=short').out.split('\n').filter(Boolean);
const outside = dates.filter((d) => d < WINDOW.start || d > WINDOW.end).length;
g(`Only work done during ${WINDOW.start} to ${WINDOW.end} counts`, outside === 0, `${dates.length - outside}/${dates.length} commits inside the window`);

// ── totals ──────────────────────────────────────────────────────────────────────────────────────
const crit = Object.keys(WEIGHTS).map((c) => {
  const cs = checks.filter((x) => x.c === c); const total = cs.reduce((a, x) => a + x.pts, 0);
  if (total !== WEIGHTS[c]) throw new Error(`${c}: checks add up to ${total}, expected ${WEIGHTS[c]}`);
  const val = (x) => (x.result === true ? 1 : x.result === false || x.result == null ? (x.result == null ? 0 : 0) : Number(x.result));
  const earned = cs.reduce((a, x) => a + x.pts * val(x), 0); const unmeasured = cs.filter((x) => x.result == null).reduce((a, x) => a + x.pts, 0);
  return { c, name: NAMES[c], weight: WEIGHTS[c], earned, unmeasured, cs };
});
const score = crit.reduce((a, x) => a + x.earned, 0); const max = Object.values(WEIGHTS).reduce((a, b) => a + b, 0); const unmeasured = crit.reduce((a, x) => a + x.unmeasured, 0);
const gaps = checks.map((x) => ({ ...x, lost: x.result == null ? 0 : x.pts * (1 - (x.result === true ? 1 : x.result === false ? 0 : Number(x.result))) })).filter((x) => x.lost > 0.05).sort((a, b) => b.lost - a.lost);

if (args.has('--json')) { console.log(JSON.stringify({ score, max, unmeasured, criteria: crit.map(({ cs, ...r }) => r), gate, gaps: gaps.map((x) => ({ label: x.label, lost: x.lost, fix: x.fix })) }, null, 2)); process.exit(0); }

const f1 = (n) => (Math.round(n * 10) / 10).toString();
const mark = (r) => (r === true || (typeof r === 'number' && r >= 0.999) ? '✔' : r == null ? '·' : r === false || r <= 0.001 ? '✘' : '◐');
const lines = [];
lines.push(`# Equora: Stellar Hacks: Full Orbit scorecard`, '');
lines.push(`**Estimated score: ${f1(score)} / ${max}**${gate.some((x) => x.ok === false && /Public/.test(x.label)) ? '  ⚠ entry not eligible while the repository is private' : ''}${unmeasured ? `  (${unmeasured} points not measured this run; add --tests for the full picture)` : ''}`, '');
lines.push('_An evidence audit against the official judging questions. Working product and code quality are mostly measured; innovation and market fit are proxies, because judges weigh quality, not only presence. Anything judges cannot confirm counts as not done._', '');
lines.push('| Criterion | Judges ask | Score |', '|---|---|---|', ...crit.map((x) => `| ${x.name} | ${QUESTIONS[x.c]} | ${f1(x.earned)} / ${x.weight} |`), '');
lines.push(`## Submission requirements (${gate.every((x) => x.ok !== false) ? 'all met' : 'NOT ELIGIBLE until these pass'})`, '', ...gate.map((x) => `- ${x.ok == null ? '·' : x.ok ? '✔' : '✘'} ${x.label}${x.note ? ` (${x.note})` : ''}`), '');
for (const x of crit) { lines.push(`## ${x.name}: ${f1(x.earned)} / ${x.weight}`, '', ...x.cs.map((k) => `- ${mark(k.result)} ${k.label} (${k.pts})${k.evidence ? ` — ${k.evidence}` : ''}`), ''); }
lines.push('## Biggest gaps (most points to gain first)', '', ...(gaps.length ? gaps.slice(0, 12).map((x) => `- **+${f1(x.lost)}** ${x.label}: ${x.fix}`) : ['- None.']), '');
const out = lines.join('\n');
console.log(out);
if (args.has('--write')) { writeFileSync(p('docs', 'HACKATHON-SCORE.md'), out + '\n'); console.log('\nwrote docs/HACKATHON-SCORE.md'); }
