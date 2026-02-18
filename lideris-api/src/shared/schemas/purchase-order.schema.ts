import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import {
  PurchaseOrderItemStatus,
  PurchaseOrderReceptionType,
  PurchaseOrderStatus,
} from '@shared/enum/purchase-order.enum';
import { Currency, LevelOfPriority } from '@shared/enum/generic.enum';
import { CommunicationMedium } from '@shared/enum/communication-medium.enum';
import { PaymentType, PaymentMethod } from '@shared/enum/quotations.enum';
import { ItemModel } from '@shared/enum/quotations.enum';

import { PurchaseOrderPaymentEvent } from '../../modules/purchase-order/payment-events/payment-event.schema';
import { PurchaseOrderPaymentStatus } from '../../modules/purchase-order/payment-events/payment-event.enum';

import { PurchaseRequest } from './purchase-request.schema';
import { Company } from './company.schema';
import { Notes } from './notes.schema';
import { Quotation } from './quotation.schema';
import { Document } from './document.schema';
import { PrePurchaseOrder } from './pre-purchase-order.schema';

@Schema({ _id: false })
export class ItemSnapshot {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  type: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, required: true, refPath: 'items.itemModel' })
  itemId: Types.ObjectId;

  @ApiProperty({ type: String, required: false, enum: ItemModel })
  @Prop({ type: String, required: false, enum: ItemModel })
  itemModel: ItemModel;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: false, example: 'Product Description' })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  unitPrice: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  quantity: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  quantityPendingReceipt: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  quantityReceived: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  quantityPendingDelivery: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  quantityDelivered: number;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, required: false })
  taxRate?: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  subTotalPerItem: number;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  snapshotDate: Date;

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [String], required: false })
  images: string[];

  @ApiProperty({ type: String, required: false, enum: PurchaseOrderItemStatus })
  @Prop({ type: String, required: false, enum: PurchaseOrderItemStatus })
  status?: string;
}

@Schema({ _id: false })
export class BussinessAdvisor {
  @ApiProperty({ type: String, required: false, example: 'John Doe' })
  @Prop({ type: String, required: false })
  name?: string;

  @ApiProperty({ type: String, required: false, example: 'Business Advisor' })
  @Prop({ type: String, required: false })
  position?: string;

  @ApiProperty({ type: String, required: false, example: 'john.doe@example.com' })
  @Prop({ type: String, required: false })
  email?: string;

  @ApiProperty({ type: String, required: false, example: '+57 317 890 1234' })
  @Prop({ type: String, required: false })
  phone?: string;
}

@Schema({ _id: false })
export class ReceptionPurchaseOrderEvent {
  @ApiProperty({ type: String, required: true, enum: PurchaseOrderReceptionType })
  @Prop({ type: String, required: true, enum: PurchaseOrderReceptionType })
  typeReception: PurchaseOrderReceptionType;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  receptionDate: Date;

  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  receptionBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  receptionNotes?: string;

  @ApiProperty({ type: [ItemSnapshot], required: false })
  @Prop({ type: [ItemSnapshot], required: false })
  items?: ItemSnapshot[];

  @ApiProperty({ type: [Types.ObjectId], required: true })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Document.name, required: true })
  evidenceDocumentsIds: Types.ObjectId[];
}

export class DelayCommunicationRecord {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Unique identifier for the communication record',
  })
  @Prop({ type: SchemaTypes.ObjectId, required: false, default: () => new Types.ObjectId() })
  _id?: Types.ObjectId;

  @ApiProperty({ type: String, required: true, description: 'Contact person name' })
  @Prop({ type: String, required: true })
  contactName: string;

  @ApiProperty({ type: String, required: true, description: 'Contact person position/role' })
  @Prop({ type: String, required: true })
  contactPosition: string;

  @ApiProperty({ type: String, required: true, description: 'Contact person phone number' })
  @Prop({ type: String, required: true })
  contactPhone: string;

  @ApiProperty({ type: String, required: true, description: 'Contact person email' })
  @Prop({ type: String, required: true })
  contactEmail: string;

  @ApiProperty({ type: Date, required: true, description: 'Date of communication' })
  @Prop({ type: Date, required: true })
  communicationDate: Date;

  @ApiProperty({
    type: String,
    enum: CommunicationMedium,
    required: true,
    description: 'Communication medium used',
  })
  @Prop({ type: String, enum: CommunicationMedium, required: true })
  communicationMedium: CommunicationMedium;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Additional notes about the communication',
  })
  @Prop({ type: String, required: false })
  notes?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Document URLs as evidence of communication',
  })
  @Prop({ type: [String], required: false, default: [] })
  evidenceDocuments?: string[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who recorded this communication',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  recordedBy?: Types.ObjectId;

  @ApiProperty({ type: Date, required: false, description: 'When this record was created' })
  @Prop({ type: Date, required: false, default: Date.now })
  createdAt?: Date;
}

// =====================================
// SNAPSHOT SCHEMAS (for parent company orders)
// =====================================

export enum PurchaseOrderType {
  STANDARD = 'standard',
  CONSOLIDATED = 'consolidated',
}

@Schema({ _id: false })
export class ResponsibleSnapshot {
  @Prop({ type: String, required: false })
  fullName?: string;

  @Prop({ type: String, required: false })
  position?: string;

  @Prop({ type: String, required: false })
  department?: string;

  @Prop({ type: Date, required: false })
  hiringDate?: Date;
}

@Schema({ _id: false })
export class AreaSnapshot {
  @Prop({ type: String, required: false })
  areaName?: string;

  @Prop({ type: String, required: false })
  reason?: string;

  @Prop({ type: [String], required: false })
  links?: string[];
}

@Schema({ _id: false })
export class PreOrderSnapshot {
  @Prop({ type: String, required: false })
  serial?: string;

  @Prop({ type: String, required: false })
  quotationSerial?: string;

  @Prop({ type: String, required: false })
  supplierName?: string;
}

@Schema({ _id: false })
export class QuotationSnapshotSummary {
  @Prop({ type: Number, required: false })
  subtotal?: number;

  @Prop({ type: Number, required: false })
  taxAmount?: number;

  @Prop({ type: Number, required: false })
  total?: number;
}

@Schema({ _id: false })
export class QuotationSnapshot {
  @Prop({ type: String, required: false })
  serial?: string;

  @Prop({ type: String, required: false })
  status?: string;

  @Prop({ type: QuotationSnapshotSummary, required: false })
  summary?: QuotationSnapshotSummary;

  @Prop({ type: [String], required: false })
  documentUrls?: string[];
}

@Schema({ _id: false })
export class SupplierSnapshot {
  @Prop({ type: String, required: false })
  name?: string;

  @Prop({ type: String, required: false })
  nit?: string;

  @Prop({ type: String, required: false })
  identificationNumber?: string;

  @Prop({ type: String, required: false })
  status?: string;

  // Contact info (for PDF)
  @Prop({ type: String, required: false })
  contactPerson?: string;

  @Prop({ type: String, required: false })
  address?: string;

  @Prop({ type: String, required: false })
  phone?: string;

  @Prop({ type: String, required: false })
  city?: string;

  // Payment info
  @Prop({ type: String, required: false })
  bankName?: string;

  @Prop({ type: String, required: false })
  bankAccountNumber?: string;

  @Prop({ type: String, required: false })
  bankAccountType?: string;

  @Prop({ type: String, required: false })
  paymentMethod?: string;

  @Prop({ type: Number, required: false })
  creditDays?: number;

  // Advisor info
  @Prop({ type: String, required: false })
  advisorName?: string;

  @Prop({ type: String, required: false })
  advisorPosition?: string;

  @Prop({ type: String, required: false })
  advisorPhone?: string;

  @Prop({ type: String, required: false })
  advisorEmail?: string;
}

export type PurchaseOrderDocument = HydratedDocument<PurchaseOrder>;

@Schema({ timestamps: true, collection: 'purchase_orders' })
export class PurchaseOrder {
  @Prop({ type: String, required: false })
  serial?: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: PurchaseRequest.name, required: false })
  purchaseRequestId: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: PrePurchaseOrder.name, required: false })
  prePurchaseOrderId?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: Quotation.name, required: false })
  quotationId: Types.ObjectId;

  @ApiProperty({ type: [ItemSnapshot], required: true })
  @Prop({ type: [ItemSnapshot], required: true })
  items: ItemSnapshot[];

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  totalAmount: number;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false, default: 0 })
  taxes: number;

  @ApiProperty({
    type: String,
    enum: Currency,
    required: false,
    default: Currency.COP,
  })
  @Prop({ type: String, enum: Currency, required: false, default: Currency.COP })
  currency: Currency;

  @ApiProperty({ type: String, required: false, enum: PaymentMethod, example: PaymentMethod.CASH })
  @Prop({ type: String, enum: PaymentMethod, required: false })
  paymentMethod: PaymentMethod;

  @ApiProperty({ type: String, required: false, enum: PaymentType, example: PaymentType.CASH })
  @Prop({ type: String, enum: PaymentType, required: false })
  paymentType: PaymentType;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, min: 1 })
  creditDays?: number;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  paymentDate?: Date;

  @ApiProperty({ type: [String] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Document', default: [] })
  paymentSupportDocuments: Types.ObjectId[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Supplier', required: false })
  selectedSupplierId: Types.ObjectId;

  @ApiProperty({
    enum: PurchaseOrderStatus,
    required: false,
    default: PurchaseOrderStatus.new,
  })
  @Prop({
    type: String,
    enum: PurchaseOrderStatus,
    required: false,
    default: PurchaseOrderStatus.new,
  })
  status: PurchaseOrderStatus;

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'User' }], required: false, default: [] })
  signatureBy: Types.ObjectId[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  paymentTerms: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  orderDate: Date;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  estimatedDelivery?: Date;

  @ApiProperty({ type: String, required: false, example: 'Additional terms and conditions' })
  @Prop({ type: String, required: false })
  deliveryAddress?: string;

  @ApiProperty({ type: Date, required: false, example: 'Additional terms and conditions' })
  @Prop({ type: String, required: false })
  additionalTermsAndConditions?: string;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isDelivered?: boolean;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  rejectionReason?: string;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  requiresAnalysis?: boolean;

  @ApiProperty({ type: [Types.ObjectId], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Notes.name, required: false, default: [] })
  notes?: Types.ObjectId[];

  @ApiProperty({
    type: Number,
    required: false,
    example: 1000000,
    description: 'The budget amount of the purchase order',
  })
  @Prop({ type: Number, required: false })
  budgetAmount?: number;

  @ApiProperty({ type: String, enum: LevelOfPriority, required: false })
  @Prop({
    type: String,
    enum: LevelOfPriority,
    required: false,
    default: LevelOfPriority.low,
  })
  priority: LevelOfPriority;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  requestBy?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  createdBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Department', required: false })
  responsibleDepartment: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Area', required: false })
  areaId?: Types.ObjectId;

  @ApiProperty({ type: [Types.ObjectId], required: false })
  @Prop({
    type: [SchemaTypes.ObjectId],
    ref: 'PurchaseWorkflowHistory',
    required: false,
    default: [],
  })
  history?: Types.ObjectId[];

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Document', required: false })
  documentUrls: Types.ObjectId[];

  @ApiProperty({ type: BussinessAdvisor, required: false })
  @Prop({ type: BussinessAdvisor, required: false })
  businessAdvisor?: BussinessAdvisor;

  @ApiProperty({
    type: [DelayCommunicationRecord],
    required: false,
    description: 'Communication records for delayed orders',
  })
  @Prop({ type: [DelayCommunicationRecord], required: false, default: [] })
  delayCommunications?: DelayCommunicationRecord[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'Reason for canceling the purchase order',
  })
  @Prop({ type: String, required: false })
  cancellationReason?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Additional observations about the order status changes',
  })
  @Prop({ type: String, required: false })
  additionalObservations?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when the order was rescheduled',
  })
  @Prop({ type: Date, required: false })
  rescheduledDate?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who rescheduled the order',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  rescheduledBy?: Types.ObjectId;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when the order was delivered',
  })
  @Prop({ type: Date, required: false })
  deliveredDate?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who delivered the order',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  deliveredBy?: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Notes about the delivery',
  })
  @Prop({ type: String, required: false })
  deliveryNotes?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'OTP code used for delivery verification',
  })
  @Prop({ type: String, required: false })
  deliveryOtpCode?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when OTP was generated for delivery',
  })
  @Prop({ type: Date, required: false })
  deliveryOtpGeneratedAt?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when OTP expires for delivery',
  })
  @Prop({ type: Date, required: false })
  deliveryOtpExpiresAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Additional observations about the delivery',
  })
  @Prop({ type: String, required: false })
  deliveryObservations?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Images or videos uploaded as delivery evidence',
  })
  @Prop({ type: [String], required: false, default: [] })
  deliveryEvidence?: string[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'Notes about the uploaded evidence',
  })
  @Prop({ type: String, required: false })
  deliveryEvidenceNotes?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when evidence was uploaded',
  })
  @Prop({ type: Date, required: false })
  evidenceUploadedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who uploaded the evidence',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  evidenceUploadedBy?: Types.ObjectId;

  @ApiProperty({
    type: [Object],
    required: false,
    description: 'Items selected for delivery with quantities',
  })
  @Prop({
    type: [
      {
        itemId: { type: SchemaTypes.ObjectId, required: true },
        itemName: { type: String, required: true },
        quantity: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        totalPrice: { type: Number, required: true },
      },
    ],
    required: false,
    default: [],
  })
  deliveryItems?: Array<{
    itemId: Types.ObjectId;
    itemName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;

  @ApiProperty({
    type: [Object],
    required: false,
    description: 'Items selected by the requester for delivery (visible to receiver)',
  })
  @Prop({ type: [Object], required: false, default: [] })
  selectedDeliveryItems?: Array<{
    itemId: Types.ObjectId;
    itemName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    type: string;
    description: string;
  }>;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when delivery was initiated',
  })
  @Prop({ type: Date, required: false })
  deliveryInitiatedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who initiated the delivery',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  deliveryInitiatedBy?: Types.ObjectId;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when delivery reception was confirmed',
  })
  @Prop({ type: Date, required: false })
  receptionConfirmedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who confirmed the delivery reception',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  receptionConfirmedBy?: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Observations about the delivery reception',
  })
  @Prop({ type: String, required: false })
  receptionObservations?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Evidence URLs for delivery reception',
  })
  @Prop({ type: [String], required: false, default: [] })
  receptionEvidence?: string[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'OTP code for delivery person',
  })
  @Prop({ type: String, required: false })
  deliveryPersonOtpCode?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when OTP for delivery person was generated',
  })
  @Prop({ type: Date, required: false })
  deliveryPersonOtpGeneratedAt?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when OTP for delivery person expires',
  })
  @Prop({ type: Date, required: false })
  deliveryPersonOtpExpiresAt?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date when delivery was completed',
  })
  @Prop({ type: Date, required: false })
  deliveryCompletedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who completed the delivery',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  deliveryCompletedBy?: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User who approved the purchase order',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  approvedBy?: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  approvedDate?: Date;

  @ApiProperty({ type: [ReceptionPurchaseOrderEvent], required: false })
  @Prop({ type: [ReceptionPurchaseOrderEvent], required: false, default: [] })
  receptionEvents?: ReceptionPurchaseOrderEvent[];

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  notificationsSupplierRequestSent?: boolean;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: true })
  lastDeliveryOfItemsCompleted?: boolean;

  @Prop({
    type: {
      subtotal: { type: Number, required: true },
      totalDiscount: { type: Number, required: true },
      taxExemptAmount: { type: Number, required: true },
      taxableBase: { type: Number, required: true },
      taxAmount: { type: Number, required: true },
      taxRate: { type: Number, required: false },
      shippingCost: { type: Number, required: true },
      total: { type: Number, required: true },
    },
    required: true,
  })
  summary: {
    subtotal: number;
    totalDiscount: number;
    taxExemptAmount: number;
    taxableBase: number;
    taxAmount: number;
    taxRate?: number;
    shippingCost: number;
    total: number;
  };

  // Private properties
  updatedAt?: Date;
  createdAt?: Date;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  wasEvaluated?: boolean;

  // ==========================================
  // CAMPOS DE EVENTOS DE PAGO
  // ==========================================

  @ApiPropertyOptional({
    type: [PurchaseOrderPaymentEvent],
    description: 'Eventos de pago asociados a la orden',
  })
  @Prop({ type: [PurchaseOrderPaymentEvent], required: false, default: [] })
  paymentEvents?: PurchaseOrderPaymentEvent[];

  @ApiPropertyOptional({
    type: Number,
    description: 'Total pagado de la orden (suma de eventos con status paid)',
    default: 0,
  })
  @Prop({ type: Number, required: false, default: 0 })
  totalPaid?: number;

  @ApiPropertyOptional({
    type: Number,
    description: 'Monto pendiente de pago (summary.total - totalInEvents)',
  })
  @Prop({ type: Number, required: false })
  pendingPayment?: number;

  @ApiPropertyOptional({
    enum: PurchaseOrderPaymentStatus,
    description: 'Estado de pago de la orden',
    default: PurchaseOrderPaymentStatus.UNPAID,
  })
  @Prop({
    type: String,
    enum: PurchaseOrderPaymentStatus,
    required: false,
    default: PurchaseOrderPaymentStatus.UNPAID,
  })
  paymentStatus?: PurchaseOrderPaymentStatus;

  // ==========================================
  // CAMPOS PARA ÓRDENES CONSOLIDADAS (PARENT COMPANY)
  // ==========================================

  @ApiPropertyOptional({
    enum: PurchaseOrderType,
    description: 'Tipo de orden: standard (original) o consolidated (para parent company)',
    default: PurchaseOrderType.STANDARD,
  })
  @Prop({
    type: String,
    enum: PurchaseOrderType,
    required: false,
    default: PurchaseOrderType.STANDARD,
  })
  orderType?: PurchaseOrderType;

  @ApiPropertyOptional({
    type: String,
    description: 'ID de la orden de compra original (solo para órdenes consolidadas)',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'PurchaseOrder', required: false })
  originPurchaseOrderId?: Types.ObjectId;

  @ApiPropertyOptional({
    type: String,
    description: 'ID de la compañía donde se originó la orden (solo para órdenes consolidadas)',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: false })
  originCompanyId?: Types.ObjectId;

  // Snapshots (solo se llenan para órdenes consolidadas)
  @ApiPropertyOptional({ type: ResponsibleSnapshot })
  @Prop({ type: ResponsibleSnapshot, required: false })
  responsibleSnapshot?: ResponsibleSnapshot;

  @ApiPropertyOptional({ type: AreaSnapshot })
  @Prop({ type: AreaSnapshot, required: false })
  areaSnapshot?: AreaSnapshot;

  @ApiPropertyOptional({ type: PreOrderSnapshot })
  @Prop({ type: PreOrderSnapshot, required: false })
  preOrderSnapshot?: PreOrderSnapshot;

  @ApiPropertyOptional({ type: QuotationSnapshot })
  @Prop({ type: QuotationSnapshot, required: false })
  quotationSnapshot?: QuotationSnapshot;

  @ApiPropertyOptional({ type: SupplierSnapshot })
  @Prop({ type: SupplierSnapshot, required: false })
  supplierSnapshot?: SupplierSnapshot;

  @ApiPropertyOptional({
    type: [String],
    description: 'URLs directas de documentos (para órdenes consolidadas)',
  })
  @Prop({ type: [String], required: false })
  documentUrlSnapshots?: string[];
}

export const PurchaseOrderSchema = SchemaFactory.createForClass(PurchaseOrder);
PurchaseOrderSchema.index({ purchaseRequestId: 1, status: 1 });
PurchaseOrderSchema.index({ selectedSupplierId: 1 });

PurchaseOrderSchema.pre('save', function (next) {
  if (!this.serial) {
    const suffix = this._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    this.serial = `OC-${suffix}${random}`;
  }
  next();
});
