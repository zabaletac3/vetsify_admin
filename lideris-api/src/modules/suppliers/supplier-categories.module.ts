// supplier-categories.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { HttpModule } from '@nestjs/axios';

import { UsersModule } from '../users/users.module';

import { SupplierCategoriesService } from './supplier-categories.service';
import { SupplierCategoriesController } from './supplier-categories.controller';
import { RutExtractionService } from './processor/rut-extraction.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Supplier.name, schema: SupplierSchema }]),
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
    UsersModule,
  ],
  controllers: [SupplierCategoriesController],
  providers: [SupplierCategoriesService, RutExtractionService],
})
export class SupplierCategoriesModule {}
