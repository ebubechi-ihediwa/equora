import { BadRequestException, Controller, ForbiddenException, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DEMO_DISCLOSURE, DEMO_PAYMENT_ASSET, PAYMENT_DECIMALS, totalCost, type AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';

const FAUCET_AMOUNT = 10_000n * 10_000_000n; // 10,000 DUSD
const FAUCET_COOLDOWN_MS = 60 * 60_000;

@ApiTags('portfolio') @ApiBearerAuth()
@Controller()
export class PortfolioController {
  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly audit: AuditService) {}

  /** Balances are read from the chain on every request; the holdings table is only refreshed from what the chain says. */
  @Roles('INVESTOR') @Get('portfolio')
  async portfolio(@CurrentUser() user: AuthUser) {
    const wallets = await this.prisma.wallet.findMany({ where: { userId: user.id, isVerified: true } });
    const offerings = await this.prisma.equityOffering.findMany({ where: { tokenContractId: { not: null } }, include: { company: true } });
    const holdings = [];
    const funds = [];
    for (const w of wallets) {
      try { funds.push({ walletAddress: w.publicKey, dusd: await this.stellar.balanceOf(this.stellar.paymentAssetId!, w.publicKey) }); } catch { /* reported via chainAvailable */ }
      for (const o of offerings) {
        const balance = await this.stellar.balanceOf(o.tokenContractId!, w.publicKey).catch(() => null);
        if (balance === null || balance === 0n) continue;
        await this.prisma.holding.upsert({
          where: { walletAddress_tokenContractId: { walletAddress: w.publicKey, tokenContractId: o.tokenContractId! } },
          update: { balance }, create: { walletAddress: w.publicKey, tokenContractId: o.tokenContractId!, balance },
        });
        holdings.push({
          walletAddress: w.publicKey, tokenContractId: o.tokenContractId, offeringId: o.id, ticker: o.ticker, company: { name: o.company.name, slug: o.company.slug, assetClass: o.company.assetClass },
          balance, referencePrice: o.pricePerShare, referenceValue: totalCost(balance, o.pricePerShare),
        });
      }
    }
    return { source: 'chain', disclosure: DEMO_DISCLOSURE, paymentDecimals: PAYMENT_DECIMALS, funds, holdings };
  }

  /** Demo funding: platform mints DUSD (demo dollars, no value) to a verified wallet. Rate limited per wallet. */
  @Roles('INVESTOR') @Post('demo/faucet')
  async faucet(@CurrentUser() user: AuthUser) {
    const wallet = await this.prisma.wallet.findFirst({ where: { userId: user.id, isVerified: true }, orderBy: { verifiedAt: 'desc' } });
    if (!wallet) throw new ForbiddenException({ code: 'WALLET_NOT_VERIFIED', message: 'Connect and verify a wallet first.' });
    const dusd = this.stellar.paymentAssetId!;
    // Claim the cooldown slot atomically (advisory lock per user) BEFORE minting, so concurrent calls cannot double-mint.
    const claim = await this.prisma.$transaction(async (db) => {
      await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'faucet:' + user.id}))`;
      const last = await db.blockchainTransaction.findFirst({ where: { userId: user.id, transactionType: 'DEMO_FAUCET', status: { not: 'FAILED' } }, orderBy: { createdAt: 'desc' } });
      if (last && Date.now() - last.createdAt.getTime() < FAUCET_COOLDOWN_MS) throw new BadRequestException({ code: 'FAUCET_COOLDOWN', message: 'The demo faucet can be used once per hour.' });
      return db.blockchainTransaction.create({ data: { userId: user.id, walletAddress: wallet.publicKey, contractId: dusd, transactionType: 'DEMO_FAUCET', status: 'PREPARED' } });
    });
    let hash: string;
    let ledger: number;
    try {
      ({ hash, ledger } = await this.stellar.platformInvoke(dusd, 'mint', [this.stellar.addr(this.stellar.platformAddress), this.stellar.addr(wallet.publicKey), this.stellar.i128(FAUCET_AMOUNT)]));
    } catch (e) {
      await this.prisma.blockchainTransaction.update({ where: { id: claim.id }, data: { status: 'FAILED', errorCode: 'FAUCET_FAILED', errorMessage: 'The demo faucet transaction failed.' } });
      throw e;
    }
    await this.prisma.blockchainTransaction.update({ where: { id: claim.id }, data: { transactionHash: hash, status: 'CONFIRMED', ledger, submittedAt: new Date(), confirmedAt: new Date() } });
    await this.audit.record({ actorId: user.id, action: 'demo.faucet', entityType: 'wallet', entityId: wallet.id });
    return { amount: FAUCET_AMOUNT, walletAddress: wallet.publicKey, transactionHash: hash, disclosure: DEMO_PAYMENT_ASSET.disclosure };
  }
}
