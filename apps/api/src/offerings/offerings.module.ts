import { Module } from '@nestjs/common';
import { OfferingsController } from './offerings.controller.js';

@Module({ controllers: [OfferingsController] })
export class OfferingsModule {}
