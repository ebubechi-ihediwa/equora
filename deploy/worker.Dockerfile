# Equora worker (Postgres-backed job queue). Build context = repository root.
FROM node:24-slim
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NODE_ENV=production
RUN corepack enable
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json .npmrc ./
COPY apps/worker/package.json apps/worker/
RUN pnpm install --frozen-lockfile --filter @equora/worker... --prod=false
COPY apps/worker apps/worker
RUN pnpm --filter @equora/worker build
WORKDIR /repo/apps/worker
CMD ["node", "dist/main.js"]
