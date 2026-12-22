# Deployment (Vercel + Railway + Stellar Testnet)

Status: **configuration is prepared and not yet deployed.** Deploying publishes the app to external accounts and puts the platform signer key on a hosted server, so it needs the owner's go-ahead. Dockerfiles were **not** build-tested (the Docker daemon was not running on the build machine).

Contracts are already on Testnet (IDs in [contracts/deployments.testnet.json](../contracts/deployments.testnet.json)); nothing to deploy there.

## 1. Railway: PostgreSQL
Add a PostgreSQL plugin. Railway exposes `DATABASE_URL`; reference it from the API and worker services (`${{Postgres.DATABASE_URL}}`).

## 2. Railway: API service
- Source: this repo, root directory `/`, config file `railway.api.json` (Dockerfile `deploy/api.Dockerfile`, health check `/api/v1/health`).
- The container applies pending migrations (`prisma migrate deploy`) on start, then runs `node dist/main.js`.
- Variables:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `AUTH_SECRET` | fresh random ≥ 32 chars (secret) |
| `CORS_ORIGINS` | the Vercel URL, e.g. `https://equora.vercel.app` (no trailing slash) |
| `COOKIE_SECURE` / `COOKIE_SAMESITE` | `true` / `none` (Vercel and Railway are different sites) |
| `SWAGGER_ENABLED` | `false` |
| `PAYMENT_ASSET_ID` | DUSD contract ID |
| `EXCHANGE_CONTRACT_ID` | exchange contract ID |
| `PLATFORM_SIGNER_SECRET` | the platform account secret (**secret**; Railway variable only, never in git) |

- Seed demo data once (from your machine with `DATABASE_URL` pointing at Railway's public URL, or a one-off Railway shell): `pnpm --filter @equora/api prisma:seed` with `SEED_DEMO_PASSWORD` set. Demo accounts are for the hackathon only.

## 3. Railway: worker service
Same repo, config file `railway.worker.json`, variables `DATABASE_URL`, `LOG_LEVEL`. (Transaction reconciliation currently runs inside the API; the worker hosts the job queue.)

## 4. Vercel: web
Import the repo, **Root Directory `apps/web`** (uses `apps/web/vercel.json`). Variables (all public): `NEXT_PUBLIC_API_URL=https://<api>.up.railway.app/api/v1`, `NEXT_PUBLIC_STELLAR_NETWORK=TESTNET`, `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015`, `NEXT_PUBLIC_SUPPORTED_WALLETS=all`.

## 5. Verify
1. `GET https://<api>/api/v1/health/ready` → database and RPC ok.
2. Open the Vercel site → the Testnet / demo banner is visible; Discover lists the three offerings.
3. Sign in, connect a wallet, run the script in [DEMO.md](DEMO.md).
4. If login works but refresh fails, check `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true` and `CORS_ORIGINS` exactly equals the web origin.

## Secrets checklist
Only `AUTH_SECRET`, `DATABASE_URL`, `PLATFORM_SIGNER_SECRET` are secret. None are in git (`.env` is ignored). Rotate `PLATFORM_SIGNER_SECRET` by deploying a new platform account and re-running the contract setup; the current key is a Testnet key with no value.
