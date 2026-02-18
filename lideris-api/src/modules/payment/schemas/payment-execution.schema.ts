// src/modules/payment/schemas/payment-execution.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@shared/schemas/user.schema';
import { Types, SchemaTypes } from 'mongoose';

import { PaymentMethodType } from '../enums/payment.enum';

@Schema({ _id: false })
export class PaymentExecution {
  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, auto: true })
  _id?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  serial?: string;

  @ApiProperty({ type: String, enum: PaymentMethodType, required: true })
  @Prop({ type: String, enum: PaymentMethodType, required: true })
  paymentMethod: PaymentMethodType;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  ammountToPay: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  amount: number;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  remainingAmount: number;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  executedAt: Date;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  reference?: string; // Referencia bancaria, número de cheque, etc.

  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  executedBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  notes?: string;
}

export const PaymentExecutionSchema = SchemaFactory.createForClass(PaymentExecution);
