import { BadRequestException, Controller, Get, NotFoundException, Param, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/index.js';
import { CatalogService } from './catalog.service.js';
import { RwaService } from './rwa.service.js';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService, private readonly rwa: RwaService) {}

  /** Real-world assets on Stellar mainnet from named issuers, verified both ways (stellar.toml and ledger home domain). Read-only. */
  @Public() @Get('rwa')
  async realWorldAssets() {
    try { return await this.rwa.list(); } catch {
      throw new ServiceUnavailableException({ code: 'CATALOG_UNAVAILABLE', message: 'The real-world asset list is unavailable right now.' });
    }
  }

  /** External, read-only data from Horizon (Testnet). Not Equora offerings and not tradable here. */
  @Public() @Get('assets')
  async assets() {
    try { return await this.catalog.list(); } catch {
      throw new ServiceUnavailableException({ code: 'CATALOG_UNAVAILABLE', message: 'The Stellar Testnet asset list is unavailable right now.' });
    }
  }

  /** One external asset with its XLM trade history. Read-only. */
  @Public() @Get('assets/:code/:issuer')
  async asset(@Param('code') code: string, @Param('issuer') issuer: string) {
    if (!/^[A-Za-z0-9]{1,12}$/.test(code) || !/^G[A-Z2-7]{55}$/.test(issuer)) throw new BadRequestException({ code: 'INVALID_ASSET', message: 'Invalid asset code or issuer.' });
    try { return await this.catalog.detail(code, issuer); } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new ServiceUnavailableException({ code: 'CATALOG_UNAVAILABLE', message: 'The Stellar Testnet asset data is unavailable right now.' });
    }
  }
}
