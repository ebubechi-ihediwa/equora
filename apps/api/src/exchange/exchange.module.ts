import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module.js';
import { MarketModule } from '../market/market.module.js';
import { MarketsController, OrdersController } from './exchange.controller.js';
import { OrdersService } from './orders.service.js';
import { SettlementService } from './settlement.service.js';

@Module({ imports: [MarketModule, TransactionsModule], controllers: [MarketsController, OrdersController], providers: [OrdersService, SettlementService], exports: [OrdersService] })
export class ExchangeModule {}
