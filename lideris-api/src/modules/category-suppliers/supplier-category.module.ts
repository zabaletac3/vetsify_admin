import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SupplierCategory, SupplierCategorySchema } from '@shared/schemas/category-supplier.schema';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';

import { UsersModule } from '../users/users.module';

import { SupplierCategoriesWithHyphenController } from './supplier-category.controller';
import { SupplierCategoryService } from './supplier-category.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SupplierCategory.name, schema: SupplierCategorySchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
    UsersModule,
  ],
  controllers: [SupplierCategoriesWithHyphenController],
  providers: [SupplierCategoryService],
  exports: [SupplierCategoryService],
})
export class SupplierCategoryModule {}
