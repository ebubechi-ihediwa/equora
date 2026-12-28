import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import { AppConfig } from './config/app-config.service.js';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { CompaniesModule } from './companies/companies.module.js';
import { HealthModule } from './health/health.module.js';
import { InvestorsModule } from './investors/investors.module.js';
import { ExchangeModule } from './exchange/exchange.module.js';
import { MarketModule } from './market/market.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { OfferingsModule } from './offerings/offerings.module.js';
import { StellarModule } from './stellar/stellar.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { UsersModule } from './users/users.module.js';
import { WalletsModule } from './wallets/wallets.module.js';
import { PasskeyModule } from './passkey/passkey.module.js';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL'),
          // Correlation id links request logs to financial records and chain transactions.
          genReqId: (req, res) => {
            const incoming = req.headers['x-correlation-id'];
            const id = typeof incoming === 'string' && /^[\w-]{8,64}$/.test(incoming) ? incoming : randomUUID();
            res.setHeader('x-correlation-id', id);
            return id;
          },
          redact: { paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'], censor: '[redacted]' },
          ...(config.isProd || config.get('NODE_ENV') === 'test' ? {} : { transport: { target: 'pino-pretty', options: { singleLine: true } } }),
        },
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({ throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }], skipIf: () => !config.get('RATE_LIMIT_ENABLED') }),
    }),
    DatabaseModule, AuditModule, StellarModule, AuthModule, UsersModule, WalletsModule, PasskeyModule,
    CompaniesModule, CatalogModule, OfferingsModule, InvestorsModule, TransactionsModule, NotificationsModule, MarketModule, ExchangeModule, HealthModule,
  ],
  providers: [
    // Order matters: rate-limit first, then authenticate, then authorise by role.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
  ],
})
export class AppModule {}
