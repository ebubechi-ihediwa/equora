import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module.js';
import { AdminController } from './admin.controller.js';
import { AdminToolsController } from './admin-tools.controller.js';
import { EligibilityService } from './eligibility.service.js';
import { OfferingDeployerService } from './offering-deployer.service.js';
import { PriceReferenceService } from './price-reference.service.js';
import { EventIndexerService } from './event-indexer.service.js';
import { IssuerController } from './issuer.controller.js';
import { PortfolioController } from './portfolio.controller.js';
import { SubscriptionsController } from './subscriptions.controller.js';

@Module({
  imports: [TransactionsModule],
  controllers: [IssuerController, AdminController, AdminToolsController, SubscriptionsController, PortfolioController],
  providers: [EligibilityService, OfferingDeployerService, EventIndexerService, PriceReferenceService],
  exports: [EligibilityService, PriceReferenceService],
})
export class MarketModule {}
