import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Currency } from '@shared/enum/generic.enum';
import { PaymentMethod, PaymentSources, PaymentStatus } from '@shared/enum/payment.enum';

export type PaymentDocument = HydratedDocument<Payment>;

@Schema({
  timestamps: true,
  collection: 'payments',
  toJSON: {
    virtuals: true,
  },
})
export class Payment {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'PurchaseOrder', required: true })
  purchaseOrderId: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Company', required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true, default: 0 })
  amount: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true, default: 0 })
  taxes: number;

  @ApiProperty({
    type: String,
    enum: Currency,
    required: true,
    default: Currency.COP,
  })
  @Prop({ type: String, enum: Currency, required: true, default: Currency.COP })
  currency: Currency;

  @ApiProperty({
    type: String,
    enum: PaymentMethod,
    required: true,
    default: PaymentMethod.BANK_TRANSFER,
  })
  @Prop({
    type: String,
    enum: PaymentMethod,
    required: true,
    default: PaymentMethod.BANK_TRANSFER,
  })
  paymentMethod: PaymentMethod;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  paymentReference: string;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  paymentDate: Date;

  @ApiProperty({
    type: String,
    enum: PaymentStatus,
    required: true,
    default: PaymentStatus.PENDING,
  })
  @Prop({
    type: String,
    enum: PaymentStatus,
    required: true,
    default: PaymentStatus.PENDING,
  })
  paymentStatus: PaymentStatus;

  @ApiProperty({
    type: String,
    enum: PaymentSources,
    required: true,
    example: PaymentSources.BBVA,
  })
  @Prop({
    type: String,
    enum: PaymentSources,
    required: true,
  })
  paymentSource: PaymentSources;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String })
  notes?: string;

  @ApiProperty({ type: Boolean, default: false })
  @Prop({ type: Boolean, default: false })
  isVerified: boolean;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  verifiedBy?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  reportedBy?: Types.ObjectId;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
PaymentSchema.index({ purchaseOrderId: 1 });
PaymentSchema.index({ company: 1 });
PaymentSchema.index({ paymentDate: 1 });
PaymentSchema.virtual('purchaseOrder', {
  ref: 'PurchaseOrder',
  localField: 'purchaseOrderId',
  foreignField: '_id',
  justOne: true,
});
PaymentSchema.virtual('company', {
  ref: 'Company',
  localField: 'company',
  foreignField: '_id',
  justOne: true,
});
