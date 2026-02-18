import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { CatalogType } from '@shared/enum/enum-parameter.enum';

import { Company } from './company.schema';

@Schema()
export class EnumParameterValue {
  @ApiProperty({ type: String, required: true, example: 'doctor' })
  @Prop({ type: String, required: true })
  value: string;

  @ApiProperty({ type: Boolean, required: false, example: true })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: boolean;

  @ApiProperty({ type: Boolean, required: false, example: false })
  @Prop({ type: Boolean, required: false, default: false })
  isDefault: boolean;

  /**@internal */
  _id?: Types.ObjectId;
}

export const EnumParameterValueSchema = SchemaFactory.createForClass(EnumParameterValue);

export type EnumParameterDocument = HydratedDocument<EnumParameter>;

@Schema({
  timestamps: true,
  collection: 'enums_parameters',
})
export class EnumParameter {
  @ApiProperty({ enum: CatalogType, required: true, example: CatalogType.EXECUTION_LOCATION })
  @Prop({ type: String, enum: CatalogType, required: true })
  name: CatalogType;

  @ApiProperty({ type: String, required: false, example: 'description of the enum parameter' })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({ type: Types.ObjectId, required: false, example: '60d21b4667d0d8992e610c85' })
  @Prop({ type: SchemaTypes.ObjectId, required: false, ref: Company.name })
  companyId: Types.ObjectId;

  @ApiProperty({ type: Boolean, required: false, example: true })
  @Prop({ type: Boolean, required: false, default: false })
  isDefault: boolean;

  @ApiProperty({
    type: [EnumParameterValue],
    required: false,
    example: [
      { _id: '60d21b4667d0d8992e610c85', value: 'doctor', isActive: true, isDefault: true },
      { _id: '60d21b4667d0d8992e610c86', value: 'nurse', isActive: true, isDefault: false },
    ],
  })
  @Prop({ type: [EnumParameterValueSchema], required: false, default: [] })
  values: EnumParameterValue[];
}

export const EnumParameterSchema = SchemaFactory.createForClass(EnumParameter);

EnumParameterSchema.index({ companyId: 1, name: 1 }, { unique: true });
EnumParameterSchema.index({ companyId: 1 });
EnumParameterSchema.index({ isDefault: 1 });
