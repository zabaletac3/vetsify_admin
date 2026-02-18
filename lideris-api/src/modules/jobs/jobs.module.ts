import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MAIN_QUEUE } from '@shared/constants/queue.constants';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PrePurchaseOrder,
  PrePurchaseOrderSchema,
} from '@shared/schemas/pre-purchase-order.schema';
import { PurchaseRequest, PurchaseRequestSchema } from '@shared/schemas/purchase-request.schema';
import { Quotation, QuotationSchema } from '@shared/schemas/quotation.schema';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { ReportService } from '@shared/services/report.service';
import { ResendProvider } from '@shared/providers/resend.provider';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistorySchema,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';
import { Area, AreaSchema } from '@shared/schemas/area.schema';

import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';

import { JobsService } from './jobs.service';
import { JobsProcessor } from './jobs.processor';
import { PurchaseOrderCreationProcessor } from './purchase-order/purchase-order-creation.processor';
import { SendPurchaseOrderEmailToSupplier } from './purchase-order/send-purchase-order-email-to-supplier';
import { GeneratePurchaseOrderPdf } from './purchase-order/generate-purchase-order-pdf';
import { RegisterApprovedItems } from './purchase-order/register-approved-items';
import { PrePurchaseOrderCreatedNotification } from './pre-purchase-order/pre-purchase-order-created.notification';
import { HandlePrePurchaseOrderHistory } from './pre-purchase-order/handle-pre-purchase-order-history';
import { RejectPurchaseRequestNotification } from './purchase-requests/reject-purchase-request.notification';
import { RejectPurchaseRequestJob } from './purchase-requests/reject-purchase-request.job';
import { CorrectionPurchaseRequestJob } from './purchase-requests/correction-purchase-request.job';
import { CorrectionPurchaseRequestNotification } from './purchase-requests/correction-purchase-request.notification';
import { CreatePrePurchaseOrderJob } from './pre-purchase-order/create-pre-purchase-order.job';
import { QuotationRequestReviewNotification } from './purchase-requests/quotation-request-review.notification';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PrePurchaseOrder.name, schema: PrePurchaseOrderSchema },
      { name: PurchaseRequest.name, schema: PurchaseRequestSchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: PurchaseWorkflowHistory.name, schema: PurchaseWorkflowHistorySchema },
      { name: Position.name, schema: PositionSchema },
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Area.name, schema: AreaSchema },
    ]),
    BullModule.registerQueue({
      name: MAIN_QUEUE,
    }),
    UsersModule,
    NotificationsModule,
  ],
  providers: [
    JobsService,
    ResendProvider,
    JobsProcessor,
    ReportService,
    CreatePrePurchaseOrderJob,
    PurchaseOrderCreationProcessor,
    SendPurchaseOrderEmailToSupplier,
    GeneratePurchaseOrderPdf,
    RegisterApprovedItems,
    PrePurchaseOrderCreatedNotification,
    HandlePrePurchaseOrderHistory,
    RejectPurchaseRequestNotification,
    RejectPurchaseRequestJob,
    CorrectionPurchaseRequestJob,
    CorrectionPurchaseRequestNotification,
    QuotationRequestReviewNotification,
  ],
  exports: [JobsService],
})
export class JobsModule {}
