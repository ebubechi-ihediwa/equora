import {
  type CanActivate, type ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser, Role } from '@equora/shared';
import { PrismaService } from '../../database/prisma.service.js';
import { IS_PUBLIC } from '../decorators/index.js';

/**
 * Global guard. Verifies the access token, then loads the user from the database so that
 * suspension and role changes take effect immediately (roles are never trusted from the token).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()])) return true;

    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException({ code: 'AUTH_REQUIRED', message: 'Authentication required.' });

    let sub: string;
    try {
      ({ sub } = await this.jwt.verifyAsync<{ sub: string }>(token));
    } catch {
      throw new UnauthorizedException({ code: 'INVALID_TOKEN', message: 'Invalid or expired access token.' });
    }

    const user = await this.prisma.user.findUnique({ where: { id: sub }, include: { roles: true } });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'ACCOUNT_UNAVAILABLE', message: 'Account is unavailable.' });
    }
    const authUser: AuthUser = {
      id: user.id, email: user.email, displayName: user.displayName,
      roles: user.roles.map((r) => r.role as Role),
    };
    req.user = authUser;
    return true;
  }
}
