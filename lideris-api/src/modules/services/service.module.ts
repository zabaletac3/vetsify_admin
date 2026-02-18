import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Service, ServiceSchema } from '@shared/schemas/service.schema';
import { ServiceCategory, ServiceCategorySchema } from '@shared/schemas/service-category.schema';
import { SupplierCategory, SupplierCategorySchema } from '@shared/schemas/category-supplier.schema';

import { UsersModule } from '../users/users.module';

import { ServiceController } from './service.controller';
import { ServiceService } from './service.service';
import { ServiceCategoryController } from './service-category.controller';
import { ServiceCategoryService } from './service-category.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Service.name, schema: ServiceSchema },
      { name: ServiceCategory.name, schema: ServiceCategorySchema },
      { name: SupplierCategory.name, schema: SupplierCategorySchema },
    ]),
    UsersModule,
  ],
  controllers: [ServiceController, ServiceCategoryController],
  providers: [ServiceService, ServiceCategoryService],
  exports: [ServiceService, ServiceCategoryService],
})
export class ServiceModule {}
