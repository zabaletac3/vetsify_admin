import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Company } from './company.schema';

export type DepartmentDocument = HydratedDocument<Department>;

@Schema({
  timestamps: true,
  collection: 'departments',
})
export class Department {
  @ApiProperty({ type: SchemaTypes.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'Cirugía' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Departamento de cirugía de la clínica.',
  })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    isArray: true,
    example: [new Types.ObjectId()],
  })
  @Prop({
    type: [SchemaTypes.ObjectId],
    ref: 'Position',
    required: false,
    default: [],
  })
  positions: Types.ObjectId[];

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: [new Types.ObjectId()],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Area', required: false, default: [] })
  areaIds: Types.ObjectId[];
}

export const DepartmentSchema = SchemaFactory.createForClass(Department);
