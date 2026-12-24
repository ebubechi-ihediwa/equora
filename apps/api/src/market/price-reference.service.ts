import { Injectable, Logger } from '@nestjs/common';
import { parseUnits, PAYMENT_DECIMALS } from '@equora/shared';
import { xdr } from '@stellar/stellar-sdk';
import { AppConfig } from '../config/app-config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { ageSeconds, feedToSharePrice, priceBand, type PriceBand } from './price-band.js';

export interface Reference extends PriceBand { asOf: string | null; oracle: { symbol: string; ageSeconds: number } | null; note?: string }
const DAY = 86_400_000;

/**
 * Reference price for an offering, used for order price bands and the "vs reference" hint.
 * Preference: fresh oracle price (SEP-40 `lastprice`, e.g. Reflector) → last settled trade within 7 days → the offering price.
 * Never trust a single source blindly: a stale or failing oracle quietly falls back instead of blocking trading.
 */
@Injectable()
export class PriceReferenceService {
  private readonly log = new Logger(PriceReferenceService.name);
  private decimalsCache: number | null = null;

  constructor(private readonly prisma: PrismaService, private readonly stellar: StellarService, private readonly config: AppConfig) {}

  get oracleId(): string | null { return this.config.get('ORACLE_CONTRACT_ID') ?? null; }
  get bandsEnabled(): boolean { return this.config.get('PRICE_BANDS') !== 'false'; }

  /** SEP-40 `Asset::Other(Symbol)` as the contract expects it. */
  private assetArg(symbol: string): xdr.ScVal { return xdr.ScVal.scvVec([xdr.ScVal.scvSymbol('Other'), xdr.ScVal.scvSymbol(symbol)]); }

  /** Live oracle price in DUSD base units per FEED unit, with its age. Null when unavailable or stale. */
  async oraclePrice(symbol: string): Promise<{ perFeedUnit: bigint; feedDecimals: number; age: number } | null> {
    const id = this.oracleId; if (!id) return null;
    try {
      this.decimalsCache ??= Number(await this.stellar.read<number>(id, 'decimals'));
      const last = await this.stellar.read<{ price: bigint; timestamp: bigint | number } | null | undefined>(id, 'lastprice', [this.assetArg(symbol)]);
      if (!last) return null;
      const age = ageSeconds(last.timestamp);
      if (age > Number(this.config.get('ORACLE_MAX_AGE_SECONDS') ?? 1800)) return null;
      return { perFeedUnit: BigInt(last.price), feedDecimals: this.decimalsCache, age };
    } catch (e) { this.log.warn(`oracle read for ${symbol} failed: ${(e as Error).message}`); return null; }
  }

  async reference(off: { id: string; pricePerShare: bigint; oracleSymbol: string | null; oracleDivisor: string | null }): Promise<Reference> {
    const oracleBand = Number(this.config.get('ORACLE_BAND_BPS') ?? 1000), marketBand = Number(this.config.get('MARKET_BAND_BPS') ?? 3000), openingBand = Number(this.config.get('OPENING_BAND_BPS') ?? 5000);
    if (off.oracleSymbol) {
      const o = await this.oraclePrice(off.oracleSymbol);
      if (o) {
        const divisor = off.oracleDivisor ? parseUnits(off.oracleDivisor, 7) : 10_000_000n;
        const ref = feedToSharePrice(o.perFeedUnit, o.feedDecimals, divisor, PAYMENT_DECIMALS);
        if (ref > 0n) return { ...priceBand(ref, 'ORACLE', oracleBand), asOf: new Date(Date.now() - o.age * 1000).toISOString(), oracle: { symbol: off.oracleSymbol, ageSeconds: o.age } };
      }
    }
    const t = await this.prisma.trade.findFirst({ where: { offeringId: off.id, status: 'SETTLED', createdAt: { gte: new Date(Date.now() - 7 * DAY) } }, orderBy: { createdAt: 'desc' }, select: { executionPrice: true, createdAt: true } });
    const note = off.oracleSymbol ? `The ${off.oracleSymbol} price feed is unavailable or stale, so the last trade is used.` : undefined;
    if (t) return { ...priceBand(t.executionPrice, 'LAST_TRADE', marketBand), asOf: t.createdAt.toISOString(), oracle: null, note };
    return { ...priceBand(off.pricePerShare, 'OFFERING', openingBand), asOf: null, oracle: null, note };
  }
}
