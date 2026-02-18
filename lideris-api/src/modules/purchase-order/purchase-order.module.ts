import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';
import { PurchaseRequest, PurchaseRequestSchema } from '@shared/schemas/purchase-request.schema';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Area, AreaSchema } from '@shared/schemas/area.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import { ResendProvider } from '@shared/providers/resend.provider';
import { ReportService } from '@shared/services/report.service';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { Service, ServiceSchema } from '@shared/schemas/service.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { Quotation, QuotationSchema } from '@shared/schemas/quotation.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderSchema,
} from '@shared/schemas/pre-purchase-order.schema';
import { BullModule } from '@nestjs/bullmq';

import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventsModule } from '../events/events.module';
import { PaymentRecords, PaymentSchema } from '../payment/schemas/payment.schema';
import { PAYMENT_WITHHOLDINGS } from '../payment/constants/payment-queue';

import { PurchaseOrderService } from './purchase-order.service';
import { PurchaseOrderController } from './purchase-order.controller';
import { DelayedOrdersSchedulerService } from './delayed-orders-scheduler.service';
import { DelayedOrdersCronService } from './delayed-orders-cron.service';
import { DelayedOrdersUnifiedService } from './delayed-orders-unified.service';
import { DeliveryNotificationService } from './delivery-notification.service';
import { DeliveryHandleService } from './delivery-handle.service';
import { DeliveryHandleController } from './delivery-handle.controller';
import { ReportController } from './report.controller';
import { CreatePurchaseOrderService } from './create-purchase-order.service';
import { PaymentEventsController } from './payment-events/payment-events.controller';
import { CreatePaymentEventService } from './payment-events/create-payment-event.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: PurchaseRequest.name, schema: PurchaseRequestSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: User.name, schema: UserSchema },
      { name: Area.name, schema: AreaSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Position.name, schema: PositionSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: PrePurchaseOrder.name, schema: PrePurchaseOrderSchema },
      { name: PaymentRecords.name, schema: PaymentSchema },
    ]),
    BullModule.registerQueue({
      name: PAYMENT_WITHHOLDINGS,
    }),
    HttpModule,
    UsersModule,
    NotificationsModule,
    EventsModule,
  ],
  controllers: [
    PaymentEventsController,
    PurchaseOrderController,
    DeliveryHandleController,
    ReportController,
  ],
  providers: [
    PurchaseOrderService,
    DelayedOrdersSchedulerService,
    DelayedOrdersCronService,
    DelayedOrdersUnifiedService,
    DeliveryNotificationService,
    DeliveryHandleService,
    ResendProvider,
    ReportService,
    CreatePurchaseOrderService,
    CreatePaymentEventService,
  ],
  exports: [PurchaseOrderService, DelayedOrdersSchedulerService, DelayedOrdersUnifiedService],
})
export class PurchaseOrderModule {}
