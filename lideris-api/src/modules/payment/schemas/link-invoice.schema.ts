import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Types, SchemaTypes } from 'mongoose';

@Schema({ _id: false })
export class LinkedInvoice {
  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  invoiceNumber?: string;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  invoiceId?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  invoiceType?: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  issueDate: Date;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  dueDate: Date;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  totalAmount: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  pendingBalance: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  amountApplied: number;

  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  remainingBalance?: number;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isFullyPaid?: boolean;

  @Prop({ type: Number, required: false })
  @ApiProperty({ type: Number, required: false })
  daysToDue?: number;
}
