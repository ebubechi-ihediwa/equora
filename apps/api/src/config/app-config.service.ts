import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.js';

/** Typed access to validated configuration. */
@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService<Env, true>) {}
  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true });
  }
  get corsOrigins(): string[] {
    return this.get('CORS_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean);
  }
  get isProd(): boolean {
    return this.get('NODE_ENV') === 'production';
  }
}
