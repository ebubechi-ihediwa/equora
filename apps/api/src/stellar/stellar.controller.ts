import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/index.js';
import { StellarService } from './stellar.service.js';

@ApiTags('stellar')
@Controller('stellar')
export class StellarController {
  constructor(private readonly stellar: StellarService) {}
  /** Public network configuration the frontend uses to validate the connected wallet's network. */
  @Public() @Get('network') network() { return this.stellar.network; }
  @Public() @Get('rpc-health') rpcHealth() { return this.stellar.rpcHealth(); }
}
