import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '@shared/enum/generic.enum';
import { Company } from '@shared/schemas/company.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { User } from '@shared/schemas/user.schema';
import { Types, SchemaTypes, HydratedDocument } from 'mongoose';
import { PurchaseOrder } from '@shared/schemas/purchase-order.schema';

import {
  PaymentMethodType,
  PaymentType,
  PaymentStatus,
  TaxDocumentStatus,
} from '../enums/payment.enum';

import { LinkedInvoice } from './link-invoice.schema';
import { RetentionInfo } from './retention-info.schema';
import { InternalClassification } from './internal-clasification.schema';
import { SupportDocument } from './support-documents.schema';
import { HistoryPayment } from './payment-history.schema';
import { Beneficiary } from './beneficiary.schema';
import { PaymentOrigin } from './payment-origin.schema';
// import { ExecutePaymentSchema } from './execute-payment.schema';
import { PaymentExecution, PaymentExecutionSchema } from './payment-execution.schema';
import { GeneratePaymentFiles } from './generate-payment-files.schema';

export type PaymentDocument = HydratedDocument<PaymentRecords>;

@Schema({ timestamps: true, collection: 'payment' })
export class PaymentRecords {
  _id: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  serial?: string;

  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: Supplier.name, required: false })
  supplierId?: Types.ObjectId;

  @ApiProperty({ type: Beneficiary, required: true })
  @Prop({ type: Beneficiary, required: true })
  beneficiary: Beneficiary;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: PurchaseOrder.name, required: false })
  purchaseOrderId?: Types.ObjectId;

  @ApiProperty({
    type: Types.ObjectId,
    required: false,
    description: 'ID del evento de pago que originó este registro',
  })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  paymentEventId?: Types.ObjectId;

  @ApiProperty({ type: [LinkedInvoice], required: false })
  @Prop({ type: [LinkedInvoice], required: false, default: [] })
  linkedInvoices?: LinkedInvoice[];

  // ==========================================
  // INFORMACIÓN FINANCIERA
  // ==========================================

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  totalInvoiceAmount: number;

  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  previousPayments?: number;

  // APPROVAL TRACKING
  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  approvedAmount: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  pendingApprovalBalance: number; // totalInvoiceAmount - approvedAmount

  // EXECUTION TRACKING
  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  executedAmount: number; // Sum of all executions

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  pendingExecutionBalance: number; // approvedAmount - executedAmount

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  paymentAmount?: number; // Alias for executedAmount (backward compatibility)

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  approvedPercentage?: number;

  @ApiProperty({ type: [RetentionInfo], required: false })
  @Prop({ type: [RetentionInfo], required: false, default: [] })
  retentions?: RetentionInfo[];

  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  totalRetentions?: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  netPaymentAmount: number;

  @ApiProperty({ type: String, enum: Currency, required: false })
  @Prop({ type: String, enum: Currency, required: false, default: Currency.COP })
  currency?: Currency;

  // ==========================================
  // TIPO Y MÉTODO DE PAGO
  // ==========================================

  @ApiProperty({ type: String, enum: PaymentType, required: true })
  @Prop({ type: String, enum: PaymentType, required: true })
  paymentType: PaymentType;

  @ApiProperty({ type: String, enum: PaymentMethodType, required: false })
  @Prop({ type: String, enum: PaymentMethodType, required: false })
  paymentMethod?: PaymentMethodType;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  creditDays?: number;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  paymentTerms?: string;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isPartialPayment?: boolean;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isAdvancePayment?: boolean;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  advanceAmount?: number;

  // ==========================================
  // FECHAS IMPORTANTES
  // ==========================================

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  dueDate: Date;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  scheduledBy?: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  scheduledPaymentDate?: Date;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  approvalDate?: Date;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  executionDate?: Date;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  paymentDate?: Date;

  // ==========================================
  // ESTADO Y PRIORIZACIÓN
  // ==========================================

  @ApiProperty({ type: String, enum: PaymentStatus, required: true })
  @Prop({ type: String, enum: PaymentStatus, required: true, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  // @ApiProperty({ type: AIPrioritization, required: false })
  // @Prop({ type: AIPrioritization, required: false })
  // aiPrioritization?: AIPrioritization;

  // ==========================================
  // INFORMACIÓN BANCARIA
  // ==========================================

  // @ApiProperty({ type: BankingInfo, required: false })
  // @Prop({ type: BankingInfo, required: false })
  // bankingInfo?: BankingInfo;

  // ==========================================
  // CLASIFICACIÓN INTERNA
  // ==========================================

  @ApiProperty({ type: InternalClassification, required: false })
  @Prop({ type: InternalClassification, required: false })
  internalClassification?: InternalClassification;

  // ==========================================
  // USUARIOS RESPONSABLES
  // ==========================================

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  createdBy?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  approvedBy?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  processedBy?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  executedBy?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  verifiedBy?: Types.ObjectId;

  // ==========================================
  // DOCUMENTOS Y TRAZABILIDAD
  // ==========================================

  @ApiProperty({ type: [SupportDocument], required: false })
  @Prop({ type: [SupportDocument], required: false, default: [] })
  supportDocuments?: SupportDocument[];

  @ApiProperty({ type: [PaymentExecution], required: false })
  @Prop({ type: [PaymentExecutionSchema], default: [] })
  executions?: PaymentExecution[];

  @ApiProperty({ type: [HistoryPayment], required: true })
  @Prop({ type: [HistoryPayment], required: true, default: [] })
  history: HistoryPayment[];

  @ApiProperty({ type: PaymentOrigin, required: true })
  @Prop({ type: PaymentOrigin, required: true })
  origin: PaymentOrigin;

  @ApiProperty({ type: [GeneratePaymentFiles], required: false })
  @Prop({ type: [GeneratePaymentFiles], required: false, default: [] })
  generatedPaymentFiles?: GeneratePaymentFiles[];

  // @ApiProperty({ type: [PaymentComment], required: false })
  // @Prop({ type: [PaymentComment], required: false, default: [] })
  // comments?: PaymentComment[];

  // ==========================================
  // INFORMACIÓN DE RECHAZO/ERROR
  // ==========================================
  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  rejectionReason?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  bankErrorMessage?: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  rejectionDate?: Date;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  rejectedBy?: Types.ObjectId;

  // ==========================================
  // AGRUPACIÓN DE PAGOS
  // ==========================================

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'PaymentGroup', required: false })
  paymentGroupId?: Types.ObjectId;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isGrouped?: boolean;

  // ==========================================
  // VALIDACIONES Y COMPLIANCE
  // ==========================================

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  hasValidFiscalDocuments?: boolean;

  @ApiProperty({ type: String, enum: TaxDocumentStatus, required: false })
  @Prop({ type: String, enum: TaxDocumentStatus, required: false })
  rutStatus?: TaxDocumentStatus;

  @ApiProperty({ type: String, enum: TaxDocumentStatus, required: false })
  @Prop({ type: String, enum: TaxDocumentStatus, required: false })
  rupStatus?: TaxDocumentStatus;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  requiresAdditionalValidation?: boolean;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  validationNotes?: string;

  // ==========================================
  // AUDITORÍA Y CONTROL
  // ==========================================

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isAudited?: boolean;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  auditedAt?: Date;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  auditedBy?: Types.ObjectId;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isCancelled?: boolean;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  cancellationReason?: string;

  // Timestamps automáticos
  createdAt?: Date;
  updatedAt?: Date;
}

export const PaymentSchema = SchemaFactory.createForClass(PaymentRecords);

PaymentSchema.index({ companyId: 1, status: 1 });
PaymentSchema.index({ supplierId: 1, status: 1 });
PaymentSchema.index({ dueDate: 1, status: 1 });
PaymentSchema.index({ scheduledPaymentDate: 1, status: 1 });
PaymentSchema.index({ 'aiPrioritization.priority': 1, status: 1 });
PaymentSchema.index({ serial: 1 }, { unique: true, sparse: true });
PaymentSchema.index({ purchaseOrderId: 1 });
PaymentSchema.index({ paymentGroupId: 1 });

PaymentSchema.pre('save', function (next) {
  if (!this.serial) {
    const suffix = this._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    this.serial = `PAY-${suffix}${random}`;
  }

  if (this.executions && this.executions.length > 0) {
    this.executions.forEach((execution) => {
      if (!execution.serial && execution._id) {
        const suffix = execution._id.toString().slice(-4).toUpperCase();
        const random = Math.random().toString(36).substring(2, 5).toUpperCase();

        execution.serial = `EXE-${suffix}${random}`; // EXE = Execution
      }
    });
  }

  next();
});
