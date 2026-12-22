import { Injectable, NotFoundException } from '@nestjs/common';
import type { Role } from '@equora/shared';
import { PrismaService } from '../database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async profile(id: string) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id }, include: { roles: true } });
    return { id: u.id, email: u.email, displayName: u.displayName, status: u.status, roles: u.roles.map((r) => r.role), createdAt: u.createdAt };
  }

  async updateProfile(id: string, displayName?: string) {
    if (displayName) await this.prisma.user.update({ where: { id }, data: { displayName: displayName.trim() } });
    return this.profile(id);
  }

  async list(page: number, pageSize: number) {
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.findMany({ include: { roles: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    return { total, page, pageSize, items: rows.map((u) => ({ id: u.id, email: u.email, displayName: u.displayName, status: u.status, roles: u.roles.map((r) => r.role), createdAt: u.createdAt })) };
  }

  async grantRole(actorId: string, userId: string, role: Role, ip?: string) {
    const exists = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!exists) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    await this.prisma.userRole.upsert({ where: { userId_role: { userId, role } }, update: {}, create: { userId, role } });
    await this.audit.record({ actorId, action: 'user.role_granted', entityType: 'User', entityId: userId, metadata: { role }, ip });
    return this.profile(userId);
  }
}
