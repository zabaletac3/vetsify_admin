import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@shared/schemas/user.schema';
import { Types, SchemaTypes } from 'mongoose';

import { PaymentEventType, PaymentStatus } from '../enums/payment.enum';

@Schema({ _id: false })
export class HistoryPayment {
  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, auto: true })
  _id?: Types.ObjectId;

  @ApiProperty({ type: String, enum: PaymentEventType, required: true })
  @Prop({ type: String, enum: PaymentEventType, required: true })
  eventType: PaymentEventType;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true, default: Date.now })
  timestamp: Date;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  performedBy?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ type: Object, required: false })
  @Prop({ type: SchemaTypes.Mixed, required: false })
  metadata?: Record<string, any>;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  previousStatus?: PaymentStatus;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  newStatus?: PaymentStatus;

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [String], required: false })
  attachments?: string[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  serial?: string;
}
