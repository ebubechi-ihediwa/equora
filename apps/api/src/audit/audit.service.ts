import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';

export interface AuditEntry {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
}

/** Append-only record of sensitive and administrative actions. Never include secrets in metadata. */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry, tx: Pick<PrismaService, 'auditLog'> = this.prisma): Promise<void> {
    await tx.auditLog.create({
      data: {
        actorId: entry.actorId ?? null, action: entry.action, entityType: entry.entityType,
        entityId: entry.entityId ?? null, metadata: entry.metadata ?? undefined, ip: entry.ip ?? null,
      },
    });
  }
}
