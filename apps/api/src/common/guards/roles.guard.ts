import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser, Role } from '@equora/shared';
import { ROLES_KEY } from '../decorators/index.js';

/** Runs after JwtAuthGuard. Routes without @Roles() only require authentication. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!required?.length) return true;
    const user = ctx.switchToHttp().getRequest().user as AuthUser | undefined;
    if (!user || !required.some((r) => user.roles.includes(r))) {
      throw new ForbiddenException({ code: 'INSUFFICIENT_ROLE', message: 'You do not have permission to perform this action.' });
    }
    return true;
  }
}
