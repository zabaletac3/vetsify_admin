import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Quotation, QuotationSchema } from '@shared/schemas/quotation.schema';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { Service, ServiceSchema } from '@shared/schemas/service.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderSchema,
} from '@shared/schemas/pre-purchase-order.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { BullModule } from '@nestjs/bull';
import { QuotationProcess, QuotationProcessSchema } from '@shared/schemas/quotation-process.schema';
import { OpenAPIProvider } from '@shared/providers/open-api.provider';
import { PurchaseRequest, PurchaseRequestSchema } from '@shared/schemas/purchase-request.schema';

import { UsersModule } from '../users/users.module';
import { QuotationGateway } from '../quotation-gateway/quotation-gateway.gateway';

import { QuotationsService } from './quotations.service';
import { QuotationsController } from './quotations.controller';
import { QuotationProcessController } from './quotation-process.controller';
import { QuotationProcessService } from './quotation-process.service';
import { AiProcessingProcessor } from './ai-processing.processor';
import { QuotationComparisonProcessor } from './ai-compare.processor';
import { ApproveQuotationService } from './services/approve-quotation.service';
import { CreateQuotationService } from './services/create-quotation.service';
import { FindAllQuotationsService } from './services/find-all-quotations.service';
import { QuotationStateFactory } from './handle-state/quotation-state.factory';
import { QuotationStateContext } from './handle-state/quotation-state.context';
import { HandleRequestReviewService } from './services/handle-request-review.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Quotation.name, schema: QuotationSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: PrePurchaseOrder.name, schema: PrePurchaseOrderSchema },
      { name: Company.name, schema: CompanySchema },
      { name: QuotationProcess.name, schema: QuotationProcessSchema },
      { name: PurchaseRequest.name, schema: PurchaseRequestSchema },
    ]),
    BullModule.registerQueue({
      name: 'ai-processing',
    }),
    BullModule.registerQueue({
      name: 'quotation-comparison',
    }),
    UsersModule,
  ],
  controllers: [QuotationsController, QuotationProcessController],
  providers: [
    QuotationsService,
    QuotationProcessService,
    AiProcessingProcessor,
    QuotationGateway,
    OpenAPIProvider,
    QuotationComparisonProcessor,
    ApproveQuotationService,
    CreateQuotationService,
    FindAllQuotationsService,
    QuotationStateFactory,
    QuotationStateContext,
    HandleRequestReviewService,
  ],
})
export class QuotationsModule {}
