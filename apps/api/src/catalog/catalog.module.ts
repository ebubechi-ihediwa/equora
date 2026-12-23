import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller.js';
import { RwaService } from './rwa.service.js';
import { CatalogService } from './catalog.service.js';

@Module({ controllers: [CatalogController], providers: [CatalogService, RwaService] })
export class CatalogModule {}
