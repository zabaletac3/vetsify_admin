import { Prop } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Company } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { SchemaFactory, Schema } from '@nestjs/mongoose';

export type AreaDocument = HydratedDocument<Area>;

@Schema({
  timestamps: true,
  collection: 'areas',
})
export class Area {
  @ApiProperty({
    type: SchemaTypes.ObjectId,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    type: SchemaTypes.ObjectId,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: true })
  departmentId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    example: 'Area 1',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Area 1 description',
  })
  @Prop({ type: String, required: false })
  description?: string;

  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const AreaSchema = SchemaFactory.createForClass(Area);

AreaSchema.index({ name: 1 });
AreaSchema.index({ companyId: 1, departmentId: 1 });
