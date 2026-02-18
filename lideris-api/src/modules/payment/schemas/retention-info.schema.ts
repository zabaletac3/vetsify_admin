import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@shared/schemas/user.schema';
import { Types, SchemaTypes } from 'mongoose';

import { RetentionType } from '../enums/payment.enum';

@Schema({ _id: false })
export class RetentionInfo {
  @ApiProperty({ type: String, enum: RetentionType, required: true })
  @Prop({ type: String, enum: RetentionType, required: true })
  type: RetentionType;

  @ApiProperty({ type: String, required: true, example: 'Retención en la fuente - Servicios' })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ type: Number, required: true, example: 1000000 })
  @Prop({ type: Number, required: true })
  baseAmount: number;

  @ApiProperty({ type: Number, required: true, example: 4 })
  @Prop({ type: Number, required: true })
  percentage: number;

  @ApiProperty({ type: Number, required: true, example: 40000 })
  @Prop({ type: Number, required: true })
  retentionAmount: number;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isManuallyEdited?: boolean;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  legalReference?: string;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true, default: Date.now })
  appliedDate: Date;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  appliedBy?: Types.ObjectId;
}
