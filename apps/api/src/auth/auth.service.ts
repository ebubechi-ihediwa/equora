import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import type { AuthUser, Role } from '@equora/shared';
import { AppConfig } from '../config/app-config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { hashPassword, randomToken, sha256Hex, verifyPassword } from '../common/utils/crypto.js';
import type { LoginDto, RegisterDto } from './dto/auth.dto.js';

export interface Session {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: AuthUser;
}

// A valid hash of a random password, used to equalise timing when the email is unknown.
let dummyHash: Promise<string> | undefined;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
    private readonly audit: AuditService,
  ) {}

  async register(dto: RegisterDto, userAgent?: string): Promise<Session> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException({ code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' });

    const passwordHash = await hashPassword(dto.password);
    const user = await this.prisma.user
      .create({
        data: { email: dto.email, passwordHash, displayName: dto.displayName.trim(), roles: { create: { role: dto.role } } },
        include: { roles: true },
      })
      .catch((e: { code?: string }) => {
        if (e.code === 'P2002') throw new ConflictException({ code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' });
        throw e;
      });
    await this.audit.record({ actorId: user.id, action: 'auth.register', entityType: 'User', entityId: user.id, metadata: { role: dto.role } });
    return this.issueSession(this.toAuthUser(user), randomUUID(), userAgent);
  }

  async login(dto: LoginDto, userAgent?: string): Promise<Session> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email }, include: { roles: true } });
    dummyHash ??= hashPassword(randomToken(16));
    const ok = await verifyPassword(dto.password, user?.passwordHash ?? (await dummyHash));
    if (!user || !ok || user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' });
    }
    return this.issueSession(this.toAuthUser(user), randomUUID(), userAgent);
  }

  /** Rotate the refresh token. Presenting an already-rotated token is treated as theft: the whole family is revoked. */
  async refresh(rawToken: string | undefined, userAgent?: string): Promise<Session> {
    if (!rawToken) throw new UnauthorizedException({ code: 'NO_REFRESH_TOKEN', message: 'Session expired.' });
    const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256Hex(rawToken) } });
    if (!record) throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN', message: 'Session expired.' });

    if (record.revokedAt) {
      await this.prisma.refreshToken.updateMany({ where: { familyId: record.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      await this.audit.record({ actorId: record.userId, action: 'auth.refresh_reuse_detected', entityType: 'RefreshToken', entityId: record.id });
      throw new UnauthorizedException({ code: 'REFRESH_REUSE', message: 'Session expired. Please sign in again.' });
    }
    if (record.expiresAt <= new Date()) throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN', message: 'Session expired.' });

    const user = await this.prisma.user.findUnique({ where: { id: record.userId }, include: { roles: true } });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException({ code: 'ACCOUNT_UNAVAILABLE', message: 'Account is unavailable.' });

    // Atomically claim the token: only one concurrent request can flip revokedAt from null.
    const claimed = await this.prisma.refreshToken.updateMany({ where: { id: record.id, revokedAt: null }, data: { revokedAt: new Date() } });
    if (claimed.count !== 1) throw new UnauthorizedException({ code: 'REFRESH_REUSE', message: 'Session expired. Please sign in again.' });
    return this.issueSession(this.toAuthUser(user), record.familyId, userAgent, record.id);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256Hex(rawToken) } });
    if (record) await this.prisma.refreshToken.updateMany({ where: { familyId: record.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { roles: true } });
    return this.toAuthUser(user);
  }

  private toAuthUser(u: { id: string; email: string; displayName: string; roles: { role: string }[] }): AuthUser {
    return { id: u.id, email: u.email, displayName: u.displayName, roles: u.roles.map((r) => r.role as Role) };
  }

  private async issueSession(user: AuthUser, familyId: string, userAgent?: string, replaces?: string): Promise<Session> {
    const expiresIn = this.config.get('ACCESS_TOKEN_TTL_SECONDS');
    const accessToken = await this.jwt.signAsync({ sub: user.id }, { expiresIn });
    const refreshToken = randomToken();
    const refreshExpiresAt = new Date(Date.now() + this.config.get('REFRESH_TOKEN_TTL_DAYS') * 86_400_000);
    const created = await this.prisma.refreshToken.create({
      data: { userId: user.id, familyId, tokenHash: sha256Hex(refreshToken), expiresAt: refreshExpiresAt, userAgent: userAgent?.slice(0, 255) },
    });
    if (replaces) await this.prisma.refreshToken.update({ where: { id: replaces }, data: { replacedBy: created.id } });
    return { accessToken, expiresIn, refreshToken, refreshExpiresAt, user };
  }
}
