import { Module } from '@nestjs/common';
import {
  PrePurchaseOrder,
  PrePurchaseOrderSchema,
} from '@shared/schemas/pre-purchase-order.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { Quotation, QuotationSchema } from '@shared/schemas/quotation.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistorySchema,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';
import { Area, AreaSchema } from '@shared/schemas/area.schema';
import { User, UserSchema } from '@shared/schemas/user.schema';

import { PrePurchaseOrderController } from './pre-purchase-order.controller';
import { PrePurchaseOrderService } from './pre-purchase-order.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PrePurchaseOrder.name, schema: PrePurchaseOrderSchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: PurchaseWorkflowHistory.name, schema: PurchaseWorkflowHistorySchema },
      { name: Area.name, schema: AreaSchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
  ],
  controllers: [PrePurchaseOrderController],
  providers: [PrePurchaseOrderService],
})
export class PrePurchaseOrderModule {}
