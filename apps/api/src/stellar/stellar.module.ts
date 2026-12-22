import { Global, Module } from '@nestjs/common';
import { StellarController } from './stellar.controller.js';
import { StellarService } from './stellar.service.js';

@Global()
@Module({ controllers: [StellarController], providers: [StellarService], exports: [StellarService] })
export class StellarModule {}
