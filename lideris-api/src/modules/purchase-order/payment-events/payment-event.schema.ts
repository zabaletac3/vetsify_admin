import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SchemaTypes, Types } from 'mongoose';

import { PaymentEventStatus } from './payment-event.enum';

@Schema({ _id: false })
export class PaymentEventInvoice {
  @Prop({ type: String, required: false })
  invoiceNumber: string;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  invoiceDate: Date;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  documentUrl: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  documentName: string;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  uploadedAt: Date;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  uploadedBy: Types.ObjectId;
}

@Schema({ _id: true })
export class PurchaseOrderPaymentEvent {
  @ApiProperty({ type: String })
  @Prop({ type: SchemaTypes.ObjectId, default: () => new Types.ObjectId() })
  _id: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'EV-001' })
  @Prop({ type: String, required: true })
  eventNumber: string;

  @ApiProperty({ type: Number, required: true, example: 5000000 })
  @Prop({ type: Number, required: true })
  amount: number;

  @ApiProperty({ type: Date, required: true, description: 'Fecha de vencimiento del evento' })
  @Prop({ type: Date, required: true })
  dueDate: Date;

  @ApiProperty({ type: PaymentEventInvoice, required: true })
  @Prop({ type: PaymentEventInvoice, required: true })
  invoice: PaymentEventInvoice;

  @ApiPropertyOptional({ type: String, description: 'ID del pago vinculado' })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'PaymentRecords', required: false })
  paymentId?: Types.ObjectId;

  @ApiProperty({ enum: PaymentEventStatus, default: PaymentEventStatus.PENDING })
  @Prop({ type: String, enum: PaymentEventStatus, default: PaymentEventStatus.PENDING })
  status: PaymentEventStatus;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  createdAt: Date;

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  notes?: string;
}
