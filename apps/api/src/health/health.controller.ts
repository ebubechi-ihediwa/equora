import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/decorators/index.js';
import { PrismaService } from '../database/prisma.service.js';

@ApiTags('health') @SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness: process is up. */
  @Public() @Get() live() { return { status: 'ok', uptimeSeconds: Math.round(process.uptime()) }; }

  /** Readiness: dependencies are reachable. Returns 503 if the database is not. */
  @Public() @Get('ready')
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'up' };
    } catch {
      throw new ServiceUnavailableException({ code: 'DATABASE_DOWN', message: 'Database is unavailable.' });
    }
  }
}
