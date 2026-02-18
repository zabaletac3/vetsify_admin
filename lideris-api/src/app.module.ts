import { MiddlewareConsumer, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { StandardResponseInterceptor } from '@shared/interceptors/standard-response.interceptor';
import { LoggerMiddleware } from '@shared/middlewares/logger.middleware';
import { HistoryUserLogMiddleware } from '@shared/middlewares/history-user-log.middleware';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ResendProvider } from '@shared/providers/resend.provider';
import { SharedModule } from '@shared/shared.module';
import { ScheduleModule } from '@nestjs/schedule';
import { PermissionsMiddleware } from '@shared/middlewares/permissions.middleware';
import { BullModule } from '@nestjs/bullmq';

import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { PurchaseRequestsModule } from './modules/purchase-requests/purchase-requests.module';
import { PurchaseOrderModule } from './modules/purchase-order/purchase-order.module';
import { RolesAndPermissionsModule } from './modules/roles-and-permissions/roles-and-permissions.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { QuotationsModule } from './modules/quotations/quotations.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { NotificationsGatewayModule } from './modules/notifications-gateway/notifications-gateway.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { HistoryUserLogsModule } from './modules/history-user-logs/history-user-logs.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { EventsModule } from './modules/events/events.module';
import { ProductsModule } from './modules/products/products.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { UploadFilesModule } from './modules/upload-files/upload-files.module';
import { SupplierCategoriesModule } from './modules/suppliers/supplier-categories.module';
import { SpecialtiesModule } from './modules/specialties/specialties.module';
import { AppsModule } from './modules/apps/apps.module';
import { WarehouseModule } from './modules/warehouse/warehouse.module';
import constants from './constants';
import { ServiceModule } from './modules/services/service.module';
import { NotesModule } from './modules/notes/notes.module';
import { EnumParameterModule } from './modules/enums-parameters/enum-parameter.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { AreaModule } from './modules/area/area.module';
import { PrePurchaseOrderModule } from './modules/pre-purchase-order/pre-purchase-order.module';
import { QuotationGatewayModule } from './modules/quotation-gateway/quotation-gateway.module';
import { ChatsModule } from './modules/chats/chats.module';
import { KnowledgeBaseModule } from './modules/knowledge-base/knowledge-base.module';
import { CurrencyModule } from './modules/currency/currency.module';
import { HumanResourcesModule } from './modules/human-resources/human-resources.module';
import { HierarchicalLevelsModule } from './modules/hierarchical-levels/hierarchical-levels.module';
import { ClinicalFormatsModule } from './modules/clinical-formats/clinical-formats.module';
import { QueueProcessModule } from './modules/queue-process/queue-process.module';
import { EvaluationsModule } from './modules/evaluations/evaluations.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { PaymentModule } from './modules/payment/payment.module';
import { WithholdingModule } from './modules/withholding/withholding.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env'],
      ignoreEnvFile: false, // Permitir archivo .env
      isGlobal: true, // Hacer global
      expandVariables: true, // Expandir variables
      load: [], // Cargar configuración adicional si es necesario
      // Priorizar variables de entorno del sistema sobre .env
      cache: false, // No cachear para que siempre lea las variables actuales
    }),
    MongooseModule.forRoot(constants.MONGO_STRING_CONNECTION, {
      dbName: constants.MONGO_DB_NAME_MAIN,
    }),
    EventEmitterModule.forRoot(),
    CacheModule.register({
      isGlobal: true,
      store: 'lideris',
      host: constants.REDIS_HOST_NAME,
      port: parseInt(constants.REDIS_PORT),
      ttl: parseInt(process.env.CACHE_TTL || '300') * 1000,
      max: 1000,
    }),
    BullModule.forRoot({
      connection: {
        host: constants.REDIS_HOST_NAME,
        port: parseInt(constants.REDIS_PORT),
      },
    }),
    ScheduleModule.forRoot(),
    SharedModule,
    UsersModule,
    AuthModule,
    PurchaseRequestsModule,
    PurchaseOrderModule,
    RolesAndPermissionsModule,
    CompaniesModule,
    QuotationsModule,
    NotificationsModule,
    NotificationsGatewayModule,
    WebhooksModule,
    PaymentsModule,
    HistoryUserLogsModule,
    SuppliersModule,
    EventsModule,
    ProductsModule,
    InventoryModule,
    ServiceModule,
    UploadFilesModule,
    WarehouseModule,
    EnumParameterModule,
    // TODO: Uncomment this when the inventory movements module is ready
    // InventoryMovementsModule,
    SupplierCategoriesModule,
    SpecialtiesModule,
    AppsModule,
    NotesModule,
    DocumentsModule,
    AreaModule,
    PrePurchaseOrderModule,
    QuotationsModule,
    QuotationGatewayModule,
    ChatsModule,
    KnowledgeBaseModule,
    CurrencyModule,
    HumanResourcesModule,
    HierarchicalLevelsModule,
    ClinicalFormatsModule,
    QueueProcessModule,
    EvaluationsModule,
    JobsModule,
    PaymentModule,
    WithholdingModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: StandardResponseInterceptor,
    },
    ResendProvider,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(LoggerMiddleware, HistoryUserLogMiddleware, PermissionsMiddleware)
      .forRoutes('*');
  }
}
