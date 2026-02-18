import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import {
  ConditionPayment,
  InstallementOption,
  ItemModel,
  ItemType,
  PaymentFrecuency,
  PaymentMethod,
  PaymentType,
  PaymentValueType,
  QuotationStatus,
  TaxStrategy,
} from '@shared/enum/quotations.enum';
import { PurchaseOrderItemStatus } from '@shared/enum/purchase-order.enum';

export type QuotationDocument = HydratedDocument<Quotation>;

@Schema({ _id: false })
export class PaymentTerms {
  @ApiProperty({ type: String, required: true, enum: PaymentType, example: PaymentType.CASH })
  @Prop({ type: String, enum: PaymentType, required: true })
  method: PaymentType;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, min: 1 })
  creditDays?: number;

  @ApiProperty({
    type: String,
    required: false,
    enum: PaymentValueType,
    example: PaymentValueType.VARIABLE,
  })
  @Prop({ type: String, enum: PaymentValueType, required: false })
  paymentValueType?: PaymentValueType;

  @ApiProperty({
    type: String,
    required: false,
    enum: ConditionPayment,
    example: ConditionPayment.FULL_PAYMENT_ADVANCE,
  })
  @Prop({ type: String, enum: ConditionPayment, required: false })
  conditionPayment?: ConditionPayment;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, min: 1, required: false })
  advancePercentage?: number;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, min: 1, required: false })
  deferredBalanceDays?: number;

  @ApiProperty({
    type: String,
    required: false,
    enum: PaymentFrecuency,
    example: PaymentFrecuency.MONTHLY,
  })
  @Prop({ type: String, enum: PaymentFrecuency, required: false })
  frecuency?: PaymentFrecuency;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, min: 1, required: false })
  numberOfPayments?: number;

  @ApiProperty({ type: String, required: false, example: 'Monday' })
  @Prop({ type: String, required: false })
  dayOfWeek?: string;

  @ApiProperty({ type: [Date], required: false, example: [new Date(), new Date()] })
  @Prop({ type: [Date], required: false })
  paymentDates?: Date[];

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, min: 0, required: false })
  installmentsQuantity?: number;

  @ApiProperty({
    type: String,
    required: false,
    enum: InstallementOption,
    example: InstallementOption.FIXED,
  })
  @Prop({ type: String, enum: InstallementOption, required: false })
  installementOption?: InstallementOption;

  @ApiProperty({ type: [Number], required: false, example: [10, 20, 30, 40] })
  @Prop({ type: [Number], min: 0, required: false })
  installmentsPercentage?: number[];

  @ApiProperty({ type: [Number], required: false, example: [10, 20, 30, 40] })
  @Prop({ type: [Number], min: 0, required: false })
  installementsValues?: number[];

  @ApiProperty({ type: String, required: false, example: 'Additional Information' })
  @Prop({ type: String, required: false })
  additionalInformation?: string;
}

@Schema({ _id: false })
export class ItemSnapshot {
  @ApiProperty({ type: String, required: true, enum: ItemType, example: ItemType.PRODUCT })
  @Prop({ type: String, enum: ItemType, required: true })
  type: ItemType;

  @ApiProperty({ type: String, enum: ItemModel, required: false })
  @Prop({ type: String, enum: ItemModel, required: false })
  itemModel?: ItemModel;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, required: true, refPath: 'items.itemModel' })
  itemId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'Product Name' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: false, example: 'Product Description' })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ type: Number, required: true, example: 10000 })
  @Prop({ type: Number, required: true })
  unitPrice: number;

  @ApiProperty({ type: Number, required: true, example: 1 })
  @Prop({ type: Number, required: true })
  quantity: number;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, required: false })
  taxRate?: number;

  @ApiProperty({ type: Number, required: false, example: 10000 })
  @Prop({ type: Number, required: false })
  subTotalPerItem: number;

  @ApiProperty({ type: Date, required: true, example: new Date() })
  @Prop({ type: Date, required: true })
  snapshotDate: Date;

  // ESTADO DEL ITEM PARA LA COTIZACION
  @ApiProperty({ type: String, required: false, enum: PurchaseOrderItemStatus })
  @Prop({ type: String, required: false, enum: PurchaseOrderItemStatus })
  status?: string;

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [String], required: false, default: [] })
  images: string[];
}

@Schema({ _id: false })
export class QuotationSummary {
  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  subtotal: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  totalDiscount: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  taxAmount: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  shippingCost: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  total: number;
}

@Schema({
  timestamps: true,
  collection: 'quotations',
})
export class Quotation {
  _id: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  serial?: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Company', required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'PrePurchaseOrder', required: true })
  prePurchaseOrderId: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Supplier', required: true })
  supplierId: Types.ObjectId;

  @ApiProperty({ type: String, enum: QuotationStatus })
  @Prop({ type: String, enum: QuotationStatus, default: QuotationStatus.DRAFT })
  status: QuotationStatus;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  rejectionReason?: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  rejectionDate?: Date;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  rejectionBy?: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  approvalDate?: Date;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  approvalBy?: Types.ObjectId;

  // ITEMS CON SNAPSHOT INMUTABLE
  @ApiProperty({ type: [ItemSnapshot] })
  @Prop({ type: [ItemSnapshot], default: [] })
  items: ItemSnapshot[];

  @ApiProperty({ type: String, required: false, enum: TaxStrategy, example: TaxStrategy.GLOBAL })
  @Prop({ type: String, enum: TaxStrategy, required: false })
  taxStrategy?: TaxStrategy;

  @ApiProperty({ type: Number, required: false, example: 10 })
  @Prop({ type: Number, required: false })
  globalTaxRate?: number;

  // COSTOS ADICIONALES
  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, default: 0, min: 0, required: false })
  shippingCost: number;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, default: 0, min: 0, required: false })
  globalDiscountPercentage: number;

  @ApiProperty({ type: String, required: false, enum: PaymentMethod, example: PaymentMethod.CASH })
  @Prop({ type: String, enum: PaymentMethod, required: false })
  paymentMethod: PaymentMethod;

  @ApiProperty({ type: String, required: false, enum: PaymentType, example: PaymentType.CASH })
  @Prop({ type: String, enum: PaymentType, required: false })
  paymentType: PaymentType;

  // TÉRMINOS COMERCIALES
  @ApiProperty({ type: PaymentTerms })
  @Prop({ type: PaymentTerms, required: false })
  paymentTerms: PaymentTerms;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  deliveryDate: Date;

  // INFORMACIÓN ADICIONAL
  @ApiProperty({ type: String })
  @Prop({ type: String, default: '' })
  additionalAgreements: string;

  @ApiProperty({ type: String })
  @Prop({ type: String, default: '' })
  observations: string;

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Document', default: [] })
  documentUrls: Types.ObjectId[];

  // METADATOS
  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  expirationDate?: Date;

  @ApiProperty({ type: QuotationSummary })
  @Prop({ type: QuotationSummary, required: false })
  summary: QuotationSummary;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  justificationForApproval?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  insufficientQuotesJustification?: string;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false })
  isContract?: boolean;

  @ApiProperty({ type: Date })
  @Prop({ type: Date, required: false })
  initContractDate?: Date;

  @ApiProperty({ type: Date })
  @Prop({ type: Date, required: false })
  endContractDate?: Date;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  requestReviewBy?: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  requestReviewDate?: Date;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  requestReviewJustification?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  requestReviewDoneBy?: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  requestReviewDoneDate?: Date;

  @ApiProperty({ type: Date })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const QuotationSchema = SchemaFactory.createForClass(Quotation);

QuotationSchema.index({ companyId: 1, deletedAt: 1, prePurchaseOrderId: 1 });
QuotationSchema.index({ supplierId: 1, status: 1 });
QuotationSchema.index({ createdBy: 1, status: 1 });
QuotationSchema.index({ deliveryDate: 1, status: 1 });

QuotationSchema.pre('save', function (next) {
  if (!this.serial) {
    const suffix = this._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    this.serial = `CO-${suffix}${random}`;
  }
  next();
});
