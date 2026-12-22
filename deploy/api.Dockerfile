# Equora API (NestJS + Prisma). Build context = repository root.  Railway: Settings → Build → Dockerfile path = deploy/api.Dockerfile
FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable && apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /repo

FROM base AS build
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json .npmrc ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @equora/api...
COPY packages/shared packages/shared
COPY apps/api apps/api
# DATABASE_URL is only needed so prisma.config.ts can load at build time; no connection is made.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm --filter @equora/shared build \
 && DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm --filter @equora/api build

FROM build AS run
ENV NODE_ENV=production
WORKDIR /repo/apps/api
EXPOSE 4000
# Apply pending migrations, then start. Railway injects PORT and DATABASE_URL.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/main.js"]
