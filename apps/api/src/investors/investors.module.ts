import { Module } from '@nestjs/common';
import { InvestorsController } from './investors.controller.js';

@Module({ controllers: [InvestorsController] })
export class InvestorsModule {}
