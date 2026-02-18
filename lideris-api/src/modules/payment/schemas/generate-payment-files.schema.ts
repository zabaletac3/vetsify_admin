import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Types, SchemaTypes } from 'mongoose';

import { DocumentStatus } from '../enums/payment.enum';

@Schema({ _id: false })
export class GeneratePaymentFiles {
  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  documentUrl: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  documentName: string;

  @Prop({ type: Number, required: true })
  @ApiProperty({ type: Number, required: true })
  paidValue: number;

  @ApiProperty({ type: String, enum: DocumentStatus, required: true })
  @Prop({ type: String, enum: DocumentStatus, required: true })
  documentStatus: DocumentStatus;

  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  generatedBy?: Types.ObjectId;

  @ApiProperty({ type: [Types.ObjectId], required: false })
  @Prop({ type: [SchemaTypes.ObjectId], required: false })
  paymentsIncluded: Types.ObjectId[];

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  dateAt: Date;
}
