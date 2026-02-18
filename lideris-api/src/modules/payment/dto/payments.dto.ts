import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Currency } from '@shared/enum/generic.enum';
import { Types } from 'mongoose';

import {
  PaymentStatus,
  PaymentType,
  PaymentMethodType,
  RetentionType,
  PaymentPriority,
  ExpenseType,
  BeneficiaryType,
  IdentificationType,
} from '../enums/payment.enum';

// ==========================================
// DTOs BASE
// ==========================================

export class BankingInfoDto {
  @ApiProperty({ type: String })
  bankName: string;

  @ApiProperty({ type: String })
  accountNumber: string;

  @ApiProperty({ type: String })
  accountType: string;

  @ApiPropertyOptional({ type: String })
  accountHolder?: string;
}

export class InternalClassificationDto {
  @ApiPropertyOptional({ type: String, example: new Types.ObjectId() })
  costCenterId?: string;

  @ApiPropertyOptional({ type: String, example: 'Cost Center Name' })
  costCenterName?: string;

  @ApiPropertyOptional({ type: String, example: new Types.ObjectId() })
  departmentId?: string;

  @ApiPropertyOptional({ type: String, example: new Types.ObjectId() })
  areaId?: string;

  @ApiPropertyOptional({ enum: ExpenseType, example: ExpenseType.OPERATIONAL })
  expenseType?: ExpenseType;
}

// ==========================================
// DTOs PARA CREACIÓN DE PAGOS DESDE ORDEN DE COMPRA
// ==========================================

export class CreatePurchasePaymentDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  companyId: string;

  @ApiProperty({ type: String, description: 'ID de la orden de compra' })
  purchaseOrderId: string;

  // @ApiPropertyOptional({ type: Number, description: 'Monto a pagar (si es diferente al total)' })
  // amount?: number;

  // @ApiPropertyOptional({ type: Date, description: 'Fecha de vencimiento del pago' })
  // dueDate?: Date;

  @ApiPropertyOptional({ type: InternalClassificationDto })
  internalClassification?: InternalClassificationDto;

  @ApiPropertyOptional({ type: String, description: 'Notas adicionales' })
  notes?: string;
}

// ==========================================
// DTOs PARA CREACIÓN DE PAGOS GENÉRICOS
// ==========================================

export class BeneficiaryDto {
  @ApiProperty({ enum: BeneficiaryType, example: BeneficiaryType.SUPPLIER })
  type: BeneficiaryType;

  @ApiProperty({ type: String, example: 'Empresa ABC S.A.S.' })
  name: string;

  @ApiProperty({ enum: IdentificationType, example: IdentificationType.NIT })
  identificationType: IdentificationType;

  @ApiProperty({ type: String, example: '900123456-7' })
  identificationNumber: string;

  @ApiPropertyOptional({ type: String, example: new Types.ObjectId() })
  referenceId?: string;

  @ApiPropertyOptional({ type: String, example: 'Supplier' })
  referenceModel?: string;

  @ApiPropertyOptional({ type: String, example: 'contacto@empresa.com' })
  email?: string;

  @ApiPropertyOptional({ type: String, example: '+57 300 123 4567' })
  phone?: string;

  @ApiPropertyOptional({ type: String, example: 'Calle 100 #15-20' })
  address?: string;

  @ApiPropertyOptional({ type: String, example: 'Bogotá' })
  city?: string;
}

export class LinkedInvoiceDto {
  @ApiProperty({ type: String })
  invoiceNumber: string;

  @ApiPropertyOptional({ type: String })
  invoiceId?: string;

  @ApiPropertyOptional({ type: String })
  invoiceType?: string;

  @ApiProperty({ type: Date })
  issueDate: Date;

  @ApiProperty({ type: Date })
  dueDate: Date;

  @ApiProperty({ type: Number })
  totalAmount: number;

  @ApiProperty({ type: Number })
  pendingBalance: number;

  @ApiProperty({ type: Number })
  amountApplied: number;
}

export class CreatePaymentDto {
  @ApiProperty({ type: String, example: new Types.ObjectId() })
  companyId: string;

  @ApiPropertyOptional({ type: String, example: new Types.ObjectId() })
  supplierId?: string;

  @ApiProperty({ type: BeneficiaryDto })
  beneficiary: BeneficiaryDto;

  @ApiPropertyOptional({ type: String })
  purchaseOrderId?: string;

  @ApiPropertyOptional({ type: [LinkedInvoiceDto] })
  linkedInvoices?: LinkedInvoiceDto[];

  @ApiProperty({ type: Number })
  totalInvoiceAmount: number;

  @ApiProperty({ type: Number })
  pendingBalance: number;

  @ApiProperty({ type: Number })
  approvedAmount: number;

  @ApiProperty({ enum: PaymentType })
  paymentType: PaymentType;

  @ApiProperty({ type: Date })
  dueDate: Date;

  @ApiPropertyOptional({ enum: Currency })
  currency?: Currency;

  @ApiPropertyOptional({ type: InternalClassificationDto })
  internalClassification?: InternalClassificationDto;
}

// ==========================================
// DTOs PARA APROBACIÓN DE PAGOS (CEO)
// ==========================================

export class ApprovePaymentDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ type: Boolean })
  isPartialPayment: boolean;

  @ApiProperty({ type: Number })
  approvedAmount: number;

  @ApiPropertyOptional({ type: Number })
  approvedPercentage?: number;

  @ApiPropertyOptional({ type: String })
  approvalComments?: string;
}

export class SchedulePaymentDto {
  @ApiProperty({ type: [String] })
  paymentIds: string[];

  @ApiProperty({ type: Date })
  scheduledPaymentDate: Date;

  @ApiPropertyOptional({ type: String })
  notes?: string;
}

// ==========================================
// DTOs PARA RETENCIONES (CONTADOR)
// ==========================================

export class ApplyRetentionDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ type: [Object] })
  retentions: RetentionInfoDto[];

  @ApiPropertyOptional({ type: Boolean })
  skipRetention?: boolean;
}

export class RetentionInfoDto {
  @ApiProperty({ enum: RetentionType })
  type: RetentionType;

  @ApiProperty({ type: String })
  description: string;

  @ApiProperty({ type: Number })
  baseAmount: number;

  @ApiProperty({ type: Number })
  percentage: number;

  @ApiProperty({ type: Number })
  retentionAmount: number;

  @ApiPropertyOptional({ type: String })
  legalReference?: string;
}

export class SelectPaymentMethodDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ enum: PaymentMethodType })
  paymentMethod: PaymentMethodType;

  @ApiPropertyOptional({ type: Object })
  bankingInfo?: BankingInfoDto;
}

// ==========================================
// DTOs PARA EJECUCIÓN DE PAGOS (TESORERÍA)
// ==========================================

export class ExecutePaymentDto {
  @ApiProperty({ type: [String] })
  paymentIds: string[];

  @ApiPropertyOptional({ type: Boolean })
  generateBankFile?: boolean;
}

export class UploadPaymentSupportDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ type: String })
  documentUrl: string;

  @ApiPropertyOptional({ type: String })
  documentName?: string;

  @ApiPropertyOptional({ type: String })
  bankReference?: string;

  @ApiPropertyOptional({ type: Date })
  transactionDate?: Date;
}

export class VerifyPaymentDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ type: Boolean })
  isVerified: boolean;

  @ApiPropertyOptional({ type: String })
  verificationNotes?: string;
}

export class GeneratePaymentFilesDto {
  @ApiProperty({ type: String, required: false })
  documentUrl: string;

  @ApiProperty({ type: String, required: true })
  documentName: string;

  @ApiProperty({ type: Date, required: false })
  dateAt: Date;

  @ApiProperty({ type: [Object], required: false })
  payments: object[];
}

// ==========================================
// DTOs PARA AGRUPACIÓN DE PAGOS
// ==========================================

export class CreatePaymentGroupDto {
  @ApiProperty({ type: [String] })
  paymentIds: string[];

  @ApiPropertyOptional({ type: String })
  groupName?: string;

  @ApiPropertyOptional({ type: String })
  description?: string;

  @ApiPropertyOptional({ enum: PaymentMethodType })
  groupedByPaymentMethod?: PaymentMethodType;
}

// ==========================================
// DTOs PARA CONSULTAS Y FILTROS
// ==========================================

export class PaymentFilterDto {
  @ApiPropertyOptional({ enum: PaymentStatus })
  status?: PaymentStatus;

  @ApiPropertyOptional({ type: String })
  supplierId?: string;

  @ApiPropertyOptional({ type: Date })
  dueDateFrom?: Date;

  @ApiPropertyOptional({ type: Date })
  dueDateTo?: Date;

  @ApiPropertyOptional({ enum: PaymentPriority })
  priority?: PaymentPriority;

  @ApiPropertyOptional({ enum: PaymentMethodType })
  paymentMethod?: PaymentMethodType;

  @ApiPropertyOptional({ type: Boolean })
  isOverdue?: boolean;

  @ApiPropertyOptional({ type: Number })
  daysUntilDue?: number;
}

// ==========================================
// RESPONSE DTOs
// ==========================================

export class PaymentSummaryDto {
  @ApiProperty({ type: Number })
  totalPayments: number;

  @ApiProperty({ type: Number })
  totalAmount: number;

  @ApiProperty({ type: Number })
  overduePayments: number;

  @ApiProperty({ type: Number })
  scheduledPayments: number;

  @ApiProperty({ type: Number })
  pendingApproval: number;

  @ApiProperty({ type: Object })
  byStatus: Record<PaymentStatus, number>;

  @ApiProperty({ type: Object })
  byPriority: Record<PaymentPriority, number>;
}

export class PaymentReportDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ type: String })
  serial: string;

  @ApiProperty({ type: String })
  supplierName: string;

  @ApiProperty({ type: String })
  invoiceNumber: string;

  @ApiProperty({ type: Number })
  amount: number;

  @ApiProperty({ enum: PaymentStatus })
  status: PaymentStatus;

  @ApiProperty({ enum: PaymentMethodType })
  paymentMethod: PaymentMethodType;

  @ApiProperty({ type: Date })
  dueDate: Date;

  @ApiProperty({ type: Date })
  executionDate?: Date;

  @ApiProperty({ type: String })
  approvedByName?: string;

  @ApiProperty({ type: String })
  executedByName?: string;
}
