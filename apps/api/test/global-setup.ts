import { execSync } from 'node:child_process';

/** Apply real migrations to the test database once per run — tests exercise the shipped schema. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://equora:equora_dev_pw@127.0.0.1:54329/equora_test';
  execSync('pnpm exec prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}
