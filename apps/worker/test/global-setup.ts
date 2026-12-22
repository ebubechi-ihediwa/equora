import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** The queue table comes from the API's Prisma migrations; apply them to the isolated test database. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://equora:equora_dev_pw@127.0.0.1:54329/equora_test';
  execSync('pnpm exec prisma migrate deploy', { cwd: fileURLToPath(new URL('../../api', import.meta.url)), stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}
