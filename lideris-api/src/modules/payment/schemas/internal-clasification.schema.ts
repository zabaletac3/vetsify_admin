import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Types, SchemaTypes } from 'mongoose';

import { ExpenseType } from '../enums/payment.enum';

@Schema({ _id: false })
export class InternalClassification {
  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  costCenterId?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  costCenterName?: string;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, required: false, ref: 'Department' })
  departmentId?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, required: false, ref: 'Area' })
  areaId?: Types.ObjectId;

  @ApiProperty({ type: String, enum: ExpenseType, required: false })
  @Prop({ type: String, enum: ExpenseType, required: false, default: ExpenseType.OPERATIONAL })
  expenseType?: ExpenseType;
}
