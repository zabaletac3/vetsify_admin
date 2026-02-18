import { Module } from '@nestjs/common';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductCategory, ProductCategorySchema } from '@shared/schemas/product-category.schema';
import { Inventory, InventorySchema } from '@shared/schemas/inventory.schema';
import { SupplierCategory, SupplierCategorySchema } from '@shared/schemas/category-supplier.schema';

import { UsersModule } from '../users/users.module';
import { InventoryModule } from '../inventory/inventory.module';
import { CompaniesModule } from '../companies/companies.module';
import { InventoriesEventsListener } from '../events/inventories.events';
import { WarehouseModule } from '../warehouse/warehouse.module';
import { SuppliersModule } from '../suppliers/suppliers.module';

import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductsCategoryService } from './products-category.service';
import { ProductsCategoryController } from './products-category.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: ProductCategory.name, schema: ProductCategorySchema },
      { name: Inventory.name, schema: InventorySchema },
      { name: SupplierCategory.name, schema: SupplierCategorySchema },
    ]),
    UsersModule,
    InventoryModule,
    CompaniesModule,
    WarehouseModule,
    SuppliersModule,
  ],
  controllers: [ProductsController, ProductsCategoryController],
  providers: [ProductsService, ProductsCategoryService, InventoriesEventsListener],
  exports: [ProductsService, ProductsCategoryService],
})
export class ProductsModule {}
