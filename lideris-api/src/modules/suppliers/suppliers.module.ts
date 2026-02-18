import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';
import { Role, RoleSchema } from '@shared/schemas/role.schema';
import { Evaluation, EvaluationSchema } from '@shared/schemas/evaluation.schema';
import {
  EvaluationTemplate,
  EvaluationTemplateSchema,
} from '@shared/schemas/evaluation-template.schema';
import { HttpModule } from '@nestjs/axios';

import { SupplierCategoryModule } from '../category-suppliers/supplier-category.module';
import { UsersModule } from '../users/users.module';

import { SuppliersService } from './suppliers.service';
import { SuppliersController } from './suppliers.controller';
import { SupplierEvaluationsService } from './supplier-evaluations.service';
import { SupplierEvaluationsController } from './supplier-evaluations.controller';
import { RutExtractionService } from './processor/rut-extraction.service';
import { RutExtractionController } from './processor/rut-extraction.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Supplier.name, schema: SupplierSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Role.name, schema: RoleSchema },
      { name: Evaluation.name, schema: EvaluationSchema },
      { name: EvaluationTemplate.name, schema: EvaluationTemplateSchema },
    ]),
    UsersModule,
    SupplierCategoryModule,
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
  ],
  controllers: [SuppliersController, SupplierEvaluationsController, RutExtractionController],
  providers: [SuppliersService, SupplierEvaluationsService, RutExtractionService],
  exports: [SuppliersService, SupplierEvaluationsService, RutExtractionService],
})
export class SuppliersModule {}
