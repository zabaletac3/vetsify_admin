import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { MongooseModule } from '@nestjs/mongoose';
import { PurchaseRequest, PurchaseRequestSchema } from '@shared/schemas/purchase-request.schema';
import { Area, AreaSchema } from '@shared/schemas/area.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderSchema,
} from '@shared/schemas/pre-purchase-order.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { SupplierCategory, SupplierCategorySchema } from '@shared/schemas/category-supplier.schema';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { Service, ServiceSchema } from '@shared/schemas/service.schema';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';

import { UsersModule } from '../users/users.module';
import { CompaniesModule } from '../companies/companies.module';
import { ProductsModule } from '../products/products.module';
import { ServiceModule } from '../services/service.module';
import { QueueProcessModule } from '../queue-process/queue-process.module';
import { InventoryModule } from '../inventory/inventory.module';

import { PurchaseRequestsService } from './purchase-requests.service';
import { PurchaseRequestsController } from './purchase-requests.controller';
import { PurchaseRequestDashboardService } from './purchase-request-dashboard.service';
import { ProductExtractionService } from './product-extraction.service';
import { ProductExtractionController } from './product-extraction.controller';
import { ConsolidationService } from './consolidation.service';
import { ConsolidationController } from './consolidation.controller';
import { HandleProductsService } from './handle-products.service';
import { HandleProductsController } from './handle-products.controller';
import { PurchaseRequestStateFactory } from './handle-state/state.factory';
import { PurchaseRequestStateContext } from './handle-state/purchase-request-state.context';
import { StateHandlerFactory } from './state-machine/state-handler.factory';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'product-extraction',
    }),
    MongooseModule.forFeature([
      { name: PurchaseRequest.name, schema: PurchaseRequestSchema },
      { name: Area.name, schema: AreaSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: PrePurchaseOrder.name, schema: PrePurchaseOrderSchema },
      { name: Company.name, schema: CompanySchema },
      { name: SupplierCategory.name, schema: SupplierCategorySchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Product.name, schema: ProductSchema },
      { name: SupplierCategory.name, schema: SupplierCategorySchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
    ]),
    InventoryModule,
    UsersModule,
    CompaniesModule,
    ProductsModule,
    ServiceModule,
    QueueProcessModule,
  ],
  controllers: [
    PurchaseRequestsController,
    ProductExtractionController,
    ConsolidationController,
    HandleProductsController,
  ],
  providers: [
    PurchaseRequestsService,
    PurchaseRequestDashboardService,
    ProductExtractionService,
    ConsolidationService,
    HandleProductsService,
    PurchaseRequestStateFactory,
    PurchaseRequestStateContext,
    StateHandlerFactory,
  ],
  exports: [PurchaseRequestStateContext],
})
export class PurchaseRequestsModule {}
