import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { Keypair } from '@stellar/stellar-sdk';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { sep53Hash } from '../src/wallets/sep53.js';

export async function createApp(): Promise<INestApplication> {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = mod.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();
  return app;
}

export const api = (app: INestApplication) => request(app.getHttpServer());

let n = 0;
export const uniqueEmail = (p = 'user') => `${p}.${Date.now()}.${n++}@test.equora`;

export async function register(app: INestApplication, role: 'INVESTOR' | 'ISSUER' = 'INVESTOR') {
  const email = uniqueEmail(role.toLowerCase());
  const res = await api(app).post('/api/v1/auth/register').send({ email, password: 'correct-horse-battery', displayName: 'Test User', role });
  return { res, email, token: res.body.data?.accessToken as string, cookies: setCookies(res), user: res.body.data?.user };
}

export async function makeAdmin(app: INestApplication, userId: string) {
  await app.get(PrismaService).userRole.create({ data: { userId, role: 'ADMIN' } });
}

/** Sign like a SEP-53 wallet would (base64 signature over sha256 of the prefixed message). */
export const signLikeWallet = (kp: Keypair, message: string) => Buffer.from(kp.sign(sep53Hash(message))).toString('base64');

export const setCookies = (res: { get(name: string): string | string[] | undefined }): string[] => {
  const v = res.get('set-cookie');
  return Array.isArray(v) ? v : v ? [v] : [];
};
