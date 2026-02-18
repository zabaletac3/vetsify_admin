import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PurchaseOrder, PurchaseOrderSchema } from '@shared/schemas/purchase-order.schema';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { BullModule } from '@nestjs/bullmq';
import { JwtModule } from '@nestjs/jwt';
import constants from 'src/constants';
import { LangChainProvider } from '@shared/providers/lang-chain.provider';

import { UploadFilesModule } from '../upload-files/upload-files.module';
import {
  WithholdingTaxConcept,
  WithholdingTaxConceptSchema,
} from '../withholding/schemas/withholding-tax-concept.schema';
import {
  IcaRetentionConceptSchema,
  WithholdingIcaConcept,
} from '../withholding/schemas/withholding-ica-concept.schema';

import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { CreatePurchasePaymentService } from './services/create-purchase-payment.service';
import { PaymentRecords, PaymentSchema } from './schemas/payment.schema';
import { AddHistoryEventService } from './services/add-history-event.service';

// Servicios de acciones
import { ApprovePaymentsService } from './services/approve-payments.service';
import { RejectPaymentService } from './services/reject-payment.service';
import { CancelPaymentService } from './services/cancel-payment.service';
import { SchedulePaymentService } from './services/schedule-payment.service';
import { ExecutePaymentService } from './services/execute-payment.service';
import { FindAndFilterPaymentsService } from './services/find-and-filter-payments.service';
import { FindByIdService } from './services/find-by-id.service';
import { HandlerPaymentsService } from './services/handler-payments.service';
import { DocumentAnalyzerAiService } from './services/management/document-analyzer-ai/document-analyzer.ai.service';
import { PaymentContextAiService } from './services/management/payment-context-ai/payment-context.ai.service';
import { MatchingAgentService } from './services/management/matching-agent/matching-agent.service';
import { SyncPaymentsService } from './services/sync-payments.service';
import { PAYMENT_QUEUE } from './constants/payment-queue';
import { PaymentSyncProducerService } from './services/payment-sync-producer.service';
import { PaymentGateway } from './services/gateways/payment.gateway';
import { PaymentSyncProcessor } from './services/processors/payment-sync.processor';
import { GenerateBankPaymentFileService } from './services/generate-bank-payment-file.service';
import { BbvaPaymentFileGeneratorService } from './services/file-generators/bbva-payment-file-generator.service';
import { ExecuteIndividualPaymentService } from './services/execute-individual-payment.service';
import { ProcessPaymentFilesService } from './services/process-payment-files.service';
import { WithholdingProcessor } from './services/processors/whithholding.processor';
import { AiCalculationService } from './services/withholding/ai-calculation.service';
import { WithholdingConceptLookupService } from './services/withholding/withholding-concept-lookup.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: PAYMENT_QUEUE,
    }),
    MongooseModule.forFeature([
      { name: PaymentRecords.name, schema: PaymentSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Company.name, schema: CompanySchema },
      { name: WithholdingTaxConcept.name, schema: WithholdingTaxConceptSchema },
      { name: WithholdingIcaConcept.name, schema: IcaRetentionConceptSchema },
    ]),
    JwtModule.register({
      secret: constants.JWT_SECRET,
    }),
    UploadFilesModule,
  ],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    CreatePurchasePaymentService,
    AddHistoryEventService,
    ApprovePaymentsService,
    RejectPaymentService,
    CancelPaymentService,
    SchedulePaymentService,
    ExecutePaymentService,
    FindAndFilterPaymentsService,
    FindByIdService,
    HandlerPaymentsService,
    DocumentAnalyzerAiService,
    PaymentContextAiService,
    MatchingAgentService,
    SyncPaymentsService,
    PaymentSyncProducerService,
    PaymentGateway,
    PaymentSyncProcessor,
    ExecuteIndividualPaymentService,
    GenerateBankPaymentFileService,
    BbvaPaymentFileGeneratorService,
    ProcessPaymentFilesService,
    LangChainProvider,
    WithholdingProcessor,
    AiCalculationService,
    WithholdingConceptLookupService,
  ],
  exports: [CreatePurchasePaymentService],
})
export class PaymentModule {}
