import { Module } from '@nestjs/common';
import { Warehouse } from '@shared/schemas/warehouse.schema';
import { WarehouseSchema } from '@shared/schemas/warehouse.schema';
import { MongooseModule } from '@nestjs/mongoose';

import { CompaniesModule } from '../companies/companies.module';

import { WarehouseController } from './warehouse.controller';
import { WarehouseService } from './warehouse.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Warehouse.name, schema: WarehouseSchema }]),
    CompaniesModule,
  ],
  controllers: [WarehouseController],
  providers: [WarehouseService],
  exports: [WarehouseService],
})
export class WarehouseModule {}
