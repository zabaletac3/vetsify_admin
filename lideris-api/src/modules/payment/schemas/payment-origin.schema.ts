import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Types, SchemaTypes } from 'mongoose';

import { PaymentOriginType } from '../enums/payment.enum';

@Schema({ _id: false })
export class PaymentOrigin {
  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, auto: true })
  _id?: Types.ObjectId;

  @ApiProperty({ type: String, enum: PaymentOriginType, required: true })
  @Prop({ type: String, enum: PaymentOriginType, required: true })
  originType?: PaymentOriginType;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  originId?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  originName?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  originSerial?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  documentUrl?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  documentName?: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  limitDate?: Date;

  @Prop({ type: Number, required: false })
  @ApiProperty({ type: Number, required: false })
  daysToLimit?: number;

  @ApiProperty({ type: Object, required: false })
  @Prop({ type: SchemaTypes.Mixed, required: false })
  metadata?: Record<string, any>;
}
