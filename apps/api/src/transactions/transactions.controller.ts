import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser } from '../common/decorators/index.js';
import { PageQuery } from '../common/pagination.js';
import { PrismaService } from '../database/prisma.service.js';
import { SubmitSignedDto } from '../market/market.dto.js';
import { TransactionsService } from './transactions.service.js';

const SAFE_SELECT = {
  id: true, transactionHash: true, network: true, contractId: true, transactionType: true, status: true,
  ledger: true, errorCode: true, errorMessage: true, submittedAt: true, confirmedAt: true, createdAt: true, expiresAt: true,
} as const;

/** A user only ever sees their own transaction records. Status values come from verified ledger outcomes. */
@ApiTags('transactions') @ApiBearerAuth()
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly prisma: PrismaService, private readonly svc: TransactionsService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query() q: PageQuery) {
    const where = { userId: user.id };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.blockchainTransaction.count({ where }),
      this.prisma.blockchainTransaction.findMany({ where, select: SAFE_SELECT, orderBy: { createdAt: 'desc' }, skip: q.skip, take: q.pageSize }),
    ]);
    return { total, page: q.page, pageSize: q.pageSize, items };
  }

  @Get(':id')
  async byId(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    let tx = await this.prisma.blockchainTransaction.findFirst({ where: { id, userId: user.id } });
    if (!tx) throw new NotFoundException({ code: 'TRANSACTION_NOT_FOUND', message: 'Transaction not found.' });
    tx = await this.svc.reconcile(tx);
    return { ...Object.fromEntries(Object.keys(SAFE_SELECT).map((k) => [k, (tx as Record<string, unknown>)[k]])), explorerUrl: tx.transactionHash ? `https://stellar.expert/explorer/testnet/tx/${tx.transactionHash}` : null };
  }

  /** The wallet signs on the client; the server only relays an envelope that matches what it prepared. */
  @Post(':id/submit')
  async submit(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SubmitSignedDto) {
    const tx = await this.svc.submitSigned(user.id, id, dto.signedXdr);
    return { id: tx.id, status: tx.status, transactionHash: tx.transactionHash };
  }
}
