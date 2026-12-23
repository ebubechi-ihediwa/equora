import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';

/** Eligibility lives in the DB (admin decision) and is *enforced* on-chain by each equity token's allowlist. */
@Injectable()
export class EligibilityService {
  private readonly log = new Logger(EligibilityService.name);
  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService) {}

  async isEligibleOnChain(tokenId: string, wallet: string): Promise<boolean> {
    return Boolean(await this.stellar.read<boolean>(tokenId, 'is_eligible', [this.stellar.addr(wallet)]));
  }

  /** Brings the token's on-chain allowlist in line with the approved DB decision. Records the sync transaction. */
  async syncToken(userId: string, wallet: string, tokenId: string, eligible: boolean): Promise<void> {
    if ((await this.isEligibleOnChain(tokenId, wallet)) === eligible) return;
    const { hash, ledger } = await this.stellar.platformInvoke(tokenId, 'set_eligible', [this.stellar.addr(wallet), this.stellar.bool(eligible)]);
    await this.prisma.blockchainTransaction.create({
      data: {
        userId, walletAddress: wallet, transactionHash: hash, contractId: tokenId, transactionType: 'ELIGIBILITY_SYNC',
        status: 'CONFIRMED', ledger, submittedAt: new Date(), confirmedAt: new Date(),
      },
    });
  }

  /** Called when an admin changes a decision: push to every active equity token. Failures leave onChainSyncedAt null. */
  async syncAll(elig: { id: string; userId: string; walletAddress: string }, eligible: boolean): Promise<boolean> {
    const tokens = await this.prisma.equityOffering.findMany({
      where: { tokenContractId: { not: null }, status: { in: ['OPEN', 'FULLY_SUBSCRIBED', 'PAUSED'] } },
      select: { tokenContractId: true },
    });
    try {
      for (const t of new Set(tokens.map((x) => x.tokenContractId!))) await this.syncToken(elig.userId, elig.walletAddress, t, eligible);
      await this.prisma.investorEligibility.update({ where: { id: elig.id }, data: { onChainSyncedAt: new Date() } });
      return true;
    } catch (e) {
      // Not fatal: settlement and subscription sync the allowlist again. But the reason must not vanish.
      this.log.warn(`Eligibility sync failed for ${elig.walletAddress}: ${(e as Error).message}`);
      return false;
    }
  }
}
