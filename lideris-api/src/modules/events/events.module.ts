import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ModulePermission, ModulePermissionSchema } from '@shared/schemas/module-permission.schema';
import { ResendProvider } from '@shared/providers/resend.provider';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Permission, PermissionSchema } from '@shared/schemas/permission.schema';
import { Inventory, InventorySchema } from '@shared/schemas/inventory.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderSchema,
} from '@shared/schemas/pre-purchase-order.schema';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';
import { PurchaseRequest, PurchaseRequestSchema } from '@shared/schemas/purchase-request.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistorySchema,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { Quotation, QuotationSchema } from '@shared/schemas/quotation.schema';
import { Role, RoleSchema } from '@shared/schemas/role.schema';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { Service, ServiceSchema } from '@shared/schemas/service.schema';
import { Parents, ParentsSchema } from '@shared/schemas/parents.schema';
import { PermissionsCacheProvider } from '@shared/providers/permissions-cache.provider';
import { ReportService } from '@shared/services/report.service';
import {
  HierarchicalLevel,
  HierarchicalLevelSchema,
} from '@shared/schemas/hierarchical-level.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';

import { CompaniesModule } from '../companies/companies.module';
import { RolesAndPermissionsModule } from '../roles-and-permissions/roles-and-permissions.module';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductsModule } from '../products/products.module';
import { ServiceModule } from '../services/service.module';
import { EnumParameterModule } from '../enums-parameters/enum-parameter.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';

import { NewCollectionDetectedEvent } from './new-collection-detected.event';
import { OtpCodeEvent } from './otp-code.event';
import { CreateCompanyPermissionsService } from './create-company-permissions.service';
import { RegisterUserAdminEvent } from './register-user-admin.event';
import { InitializeEnumsCompanyEvent } from './initialize-enums-company.event';
import { PurchaseEvents } from './purchase.events';
import { PrePurchaseOrderEvents } from './pre-purchase-order.events';
import { PurchaseOrderEvents } from './purchase-order.events';
import { SupplierReviewRequestEvent } from './supplier-review-request.event';
import { QuotationsEvents } from './quoations.events';
import { NotificationsEvents } from './notifications.events';
import { UserEvents } from './user.events';
import { PurchaseOrderCreatedEvent } from './purchase-order-created.event';
import { PositionEvents } from './position.events.ts';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: ModulePermission.name, schema: ModulePermissionSchema },
      { name: Permission.name, schema: PermissionSchema },
      { name: Inventory.name, schema: InventorySchema },
      { name: PrePurchaseOrder.name, schema: PrePurchaseOrderSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: PurchaseRequest.name, schema: PurchaseRequestSchema },
      { name: PurchaseWorkflowHistory.name, schema: PurchaseWorkflowHistorySchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: Role.name, schema: RoleSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Parents.name, schema: ParentsSchema },
      { name: HierarchicalLevel.name, schema: HierarchicalLevelSchema },
      { name: Position.name, schema: PositionSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
    UsersModule,
    CompaniesModule,
    RolesAndPermissionsModule,
    InventoryModule,
    ProductsModule,
    ServiceModule,
    EnumParameterModule,
    NotificationsModule,
    NotificationsModule,
  ],
  providers: [
    OtpCodeEvent,
    ResendProvider,
    NewCollectionDetectedEvent,
    CreateCompanyPermissionsService,
    RegisterUserAdminEvent,
    InitializeEnumsCompanyEvent,
    PurchaseEvents,
    PrePurchaseOrderEvents,
    PurchaseOrderEvents,
    SupplierReviewRequestEvent,
    NotificationsEvents,
    QuotationsEvents,
    NotificationsEvents,
    UserEvents,
    PermissionsCacheProvider,
    ReportService,
    PurchaseOrderCreatedEvent,
    PositionEvents,
  ],
  exports: [
    OtpCodeEvent,
    NewCollectionDetectedEvent,
    RegisterUserAdminEvent,
    InitializeEnumsCompanyEvent,
    PurchaseEvents,
    PrePurchaseOrderEvents,
    PurchaseOrderEvents,
    SupplierReviewRequestEvent,
    NotificationsEvents,
    QuotationsEvents,
    NotificationsEvents,
    PurchaseOrderCreatedEvent,
    PositionEvents,
  ],
})
export class EventsModule {}
