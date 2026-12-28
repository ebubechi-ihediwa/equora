import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { WalletDto } from '@equora/shared';
import { AppConfig } from '../config/app-config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { Wallet } from '../generated/prisma/client.js';
import { isValidStellarPublicKey, verifyWalletSignature } from './sep53.js';
import type { AssociatePasskeyWalletDto, AssociateWalletDto, VerifyPasskeyWalletDto, VerifyWalletDto } from './dto/wallet.dto.js';

const NETWORK = 'TESTNET';

@Injectable()
export class WalletsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly audit: AuditService,
    private readonly stellar: StellarService,
  ) {}

  toDto(w: Wallet): WalletDto {
    return { id: w.id, publicKey: w.publicKey, network: w.network, walletProvider: w.walletProvider, isVerified: w.isVerified, createdAt: w.createdAt.toISOString() };
  }

  /** Step 1: register the claimed address and issue a single-use, expiring challenge. Not proof of ownership. */
  async associate(userId: string, dto: AssociateWalletDto) {
    if (!isValidStellarPublicKey(dto.publicKey)) {
      throw new BadRequestException({ code: 'INVALID_PUBLIC_KEY', message: 'Not a valid Stellar public key.' });
    }
    const existing = await this.prisma.wallet.findUnique({ where: { publicKey_network: { publicKey: dto.publicKey, network: NETWORK } } });
    if (existing && existing.userId !== userId && existing.isVerified) {
      throw new ConflictException({ code: 'WALLET_ALREADY_LINKED', message: 'This wallet is already linked to another account.' });
    }
    const wallet = existing && existing.userId === userId
      ? await this.prisma.wallet.update({ where: { id: existing.id }, data: { walletProvider: dto.walletProvider ?? existing.walletProvider } })
      : existing // unverified claim by someone else: it proves nothing, so it is re-assigned until someone verifies
        ? await this.prisma.wallet.update({ where: { id: existing.id }, data: { userId, walletProvider: dto.walletProvider ?? null, isVerified: false, verifiedAt: null } })
        : await this.prisma.wallet.create({ data: { userId, publicKey: dto.publicKey, network: NETWORK, walletProvider: dto.walletProvider ?? null } });

    const ttl = this.config.get('WALLET_CHALLENGE_TTL_SECONDS');
    const issued = new Date();
    const expiresAt = new Date(issued.getTime() + ttl * 1000);
    const nonce = randomBytes(24).toString('hex');
    const message = [
      'Equora wallet verification',
      `Account: ${userId}`,
      `Wallet: ${dto.publicKey}`,
      `Network: ${NETWORK}`,
      `Nonce: ${nonce}`,
      `Issued: ${issued.toISOString()}`,
      `Expires: ${expiresAt.toISOString()}`,
      'Signing proves you control this wallet. It does not authorise any transaction or transfer.',
    ].join('\n');

    const challenge = await this.prisma.walletChallenge.create({
      data: { userId, publicKey: dto.publicKey, network: NETWORK, nonce, message, expiresAt },
    });
    return { wallet: this.toDto(wallet), challenge: { id: challenge.id, message, expiresAt } };
  }

  /** Step 2: verify the wallet's signature over the challenge. The challenge is consumed atomically (single use). */
  async verify(userId: string, dto: VerifyWalletDto, ip?: string) {
    const ch = await this.prisma.walletChallenge.findUnique({ where: { id: dto.challengeId } });
    if (!ch || ch.userId !== userId) throw new NotFoundException({ code: 'CHALLENGE_NOT_FOUND', message: 'Challenge not found.' });
    if (ch.consumedAt) throw new BadRequestException({ code: 'CHALLENGE_USED', message: 'This challenge was already used.' });
    if (ch.expiresAt <= new Date()) throw new BadRequestException({ code: 'CHALLENGE_EXPIRED', message: 'Challenge expired. Request a new one.' });

    if (!verifyWalletSignature(ch.publicKey, ch.message, dto.signature)) {
      await this.audit.record({ actorId: userId, action: 'wallet.verify_failed', entityType: 'Wallet', entityId: ch.publicKey, ip });
      throw new BadRequestException({ code: 'INVALID_SIGNATURE', message: 'Signature does not match this wallet.' });
    }

    const wallet = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.walletChallenge.updateMany({ where: { id: ch.id, consumedAt: null }, data: { consumedAt: new Date() } });
      if (claimed.count !== 1) throw new BadRequestException({ code: 'CHALLENGE_USED', message: 'This challenge was already used.' });
      const row = await tx.wallet.findUnique({ where: { publicKey_network: { publicKey: ch.publicKey, network: ch.network } } });
      if (row && row.userId !== userId && row.isVerified) {
        throw new ConflictException({ code: 'WALLET_ALREADY_LINKED', message: 'This wallet is already linked to another account.' });
      }
      return row
        ? tx.wallet.update({ where: { id: row.id }, data: { userId, isVerified: true, verifiedAt: new Date() } })
        : tx.wallet.create({ data: { userId, publicKey: ch.publicKey, network: ch.network, isVerified: true, verifiedAt: new Date() } });
    });
    await this.audit.record({ actorId: userId, action: 'wallet.verified', entityType: 'Wallet', entityId: wallet.id, metadata: { publicKey: wallet.publicKey }, ip });
    return this.toDto(wallet);
  }

  private passkeyProof(wallet: string) {
    const dusd = this.stellar.paymentAssetId;
    if (this.config.get('PASSKEYS_ENABLED') !== 'true' || !dusd) throw new BadRequestException({ code: 'PASSKEYS_DISABLED', message: 'Passkey wallets are not enabled on this server.' });
    // A harmless call that needs the wallet's authorisation: move 0 DUSD to itself. It is only ever simulated, never submitted.
    return { contract: dusd, method: 'transfer', args: [this.stellar.addr(wallet), this.stellar.addr(wallet), this.stellar.i128(0n)] };
  }

  /** Passkey step 1: register the smart wallet and issue an authorisation entry for the passkey to sign. */
  async associatePasskey(userId: string, dto: AssociatePasskeyWalletDto) {
    const p = this.passkeyProof(dto.publicKey);
    const existing = await this.prisma.wallet.findUnique({ where: { publicKey_network: { publicKey: dto.publicKey, network: NETWORK } } });
    if (existing && existing.userId !== userId && existing.isVerified) throw new ConflictException({ code: 'WALLET_ALREADY_LINKED', message: 'This wallet is already linked to another account.' });
    const { entries, validUntil } = await this.stellar.preparePartyAuth(p.contract, p.method, p.args, [dto.publicKey]);
    const wallet = existing
      ? await this.prisma.wallet.update({ where: { id: existing.id }, data: { userId, walletProvider: 'passkey', ...(existing.userId === userId ? {} : { isVerified: false, verifiedAt: null }) } })
      : await this.prisma.wallet.create({ data: { userId, publicKey: dto.publicKey, network: NETWORK, walletProvider: 'passkey' } });
    const expiresAt = new Date(Date.now() + this.config.get('WALLET_CHALLENGE_TTL_SECONDS') * 1000);
    const challenge = await this.prisma.walletChallenge.create({ data: { userId, publicKey: dto.publicKey, network: NETWORK, nonce: String(validUntil), message: entries[0]!, expiresAt } });
    return { wallet: this.toDto(wallet), challenge: { id: challenge.id, entryXdr: entries[0]!, validUntil, expiresAt } };
  }

  /** Passkey step 2: the wallet contract itself must accept the signed entry (checked by simulation). Consumed once. */
  async verifyPasskey(userId: string, dto: VerifyPasskeyWalletDto, ip?: string) {
    const ch = await this.prisma.walletChallenge.findUnique({ where: { id: dto.challengeId } });
    if (!ch || ch.userId !== userId) throw new NotFoundException({ code: 'CHALLENGE_NOT_FOUND', message: 'Challenge not found.' });
    if (ch.consumedAt) throw new BadRequestException({ code: 'CHALLENGE_USED', message: 'This challenge was already used.' });
    if (ch.expiresAt <= new Date()) throw new BadRequestException({ code: 'CHALLENGE_EXPIRED', message: 'Challenge expired. Request a new one.' });
    const p = this.passkeyProof(ch.publicKey);
    if (!this.stellar.verifyPasskeyEntry(ch.message, dto.signedEntry, ch.publicKey)) {
      await this.audit.record({ actorId: userId, action: 'wallet.verify_failed', entityType: 'Wallet', entityId: ch.publicKey, ip });
      throw new BadRequestException({ code: 'INVALID_SIGNATURE', message: 'The passkey signature does not match this wallet and challenge.' });
    }
    await this.stellar.invokeWithEntries(p.contract, p.method, p.args, [dto.signedEntry], true);
    const wallet = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.walletChallenge.updateMany({ where: { id: ch.id, consumedAt: null }, data: { consumedAt: new Date() } });
      if (claimed.count !== 1) throw new BadRequestException({ code: 'CHALLENGE_USED', message: 'This challenge was already used.' });
      const row = await tx.wallet.findUnique({ where: { publicKey_network: { publicKey: ch.publicKey, network: ch.network } } });
      if (row && row.userId !== userId && row.isVerified) throw new ConflictException({ code: 'WALLET_ALREADY_LINKED', message: 'This wallet is already linked to another account.' });
      return row
        ? tx.wallet.update({ where: { id: row.id }, data: { userId, isVerified: true, verifiedAt: new Date(), walletProvider: 'passkey' } })
        : tx.wallet.create({ data: { userId, publicKey: ch.publicKey, network: ch.network, isVerified: true, verifiedAt: new Date(), walletProvider: 'passkey' } });
    });
    await this.audit.record({ actorId: userId, action: 'wallet.verified', entityType: 'Wallet', entityId: wallet.id, metadata: { publicKey: wallet.publicKey, passkey: true }, ip });
    return this.toDto(wallet);
  }

  async list(userId: string): Promise<WalletDto[]> {
    const rows = await this.prisma.wallet.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return rows.map((w) => this.toDto(w));
  }

  async remove(userId: string, id: string): Promise<void> {
    const res = await this.prisma.wallet.deleteMany({ where: { id, userId } });
    if (res.count === 0) throw new NotFoundException({ code: 'WALLET_NOT_FOUND', message: 'Wallet not found.' });
    await this.audit.record({ actorId: userId, action: 'wallet.removed', entityType: 'Wallet', entityId: id });
  }

  private async ownedWallet(userId: string, id: string) {
    const wallet = await this.prisma.wallet.findFirst({ where: { id, userId } });
    if (!wallet) throw new NotFoundException({ code: 'WALLET_NOT_FOUND', message: 'Wallet not found.' });
    return wallet;
  }

  /** Whether the wallet's classic account exists on Testnet (trading and subscribing need it). */
  async account(userId: string, id: string) {
    const wallet = await this.ownedWallet(userId, id);
    return { publicKey: wallet.publicKey, funded: await this.stellar.accountExists(wallet.publicKey) };
  }

  /** Creates and funds the account with free Testnet XLM through Friendbot. Only for a wallet the user has verified. */
  async fund(userId: string, id: string) {
    const wallet = await this.ownedWallet(userId, id);
    if (!wallet.isVerified) throw new BadRequestException({ code: 'WALLET_NOT_VERIFIED', message: 'Verify this wallet before funding it.' });
    if (this.stellar.isContractAccount(wallet.publicKey)) return { publicKey: wallet.publicKey, funded: true };
    if (!(await this.stellar.accountExists(wallet.publicKey))) {
      const res = await fetch(`${this.config.get('FRIENDBOT_URL')}/?addr=${encodeURIComponent(wallet.publicKey)}`, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
      if (!res?.ok) throw new BadRequestException({ code: 'FUNDING_FAILED', message: 'The Testnet faucet could not fund this account. Try again in a moment.' });
      await this.audit.record({ actorId: userId, action: 'wallet.fund', entityType: 'wallet', entityId: wallet.id });
    }
    return { publicKey: wallet.publicKey, funded: await this.stellar.accountExists(wallet.publicKey) };
  }

  /** Native XLM balance from Horizon (Testnet). Token balances are read from Soroban contracts from M2. */
  async balances(userId: string, id: string) {
    const wallet = await this.prisma.wallet.findFirst({ where: { id, userId } });
    if (!wallet) throw new NotFoundException({ code: 'WALLET_NOT_FOUND', message: 'Wallet not found.' });
    if (this.stellar.isContractAccount(wallet.publicKey)) return { publicKey: wallet.publicKey, funded: true, balances: [] };
    const res = await fetch(`${this.config.get('HORIZON_URL')}/accounts/${wallet.publicKey}`, { signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (!res) throw new BadRequestException({ code: 'HORIZON_UNAVAILABLE', message: 'Could not reach the Stellar network.' });
    if (res.status === 404) return { publicKey: wallet.publicKey, funded: false, balances: [] };
    if (!res.ok) throw new BadRequestException({ code: 'HORIZON_ERROR', message: 'Stellar network returned an error.' });
    const body = (await res.json()) as { balances: { asset_type: string; asset_code?: string; asset_issuer?: string; balance: string }[] };
    return {
      publicKey: wallet.publicKey, funded: true,
      balances: body.balances.map((b) => ({ asset: b.asset_type === 'native' ? 'XLM' : `${b.asset_code}:${b.asset_issuer}`, balance: b.balance })),
    };
  }
}
