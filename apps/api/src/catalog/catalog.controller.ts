import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/index.js';
import { CatalogService } from './catalog.service.js';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  /** External, read-only data from Horizon (Testnet). Not Equora offerings and not tradable here. */
  @Public() @Get('assets')
  async assets() {
    try { return await this.catalog.list(); } catch {
      throw new ServiceUnavailableException({ code: 'CATALOG_UNAVAILABLE', message: 'The Stellar Testnet asset list is unavailable right now.' });
    }
  }
}
