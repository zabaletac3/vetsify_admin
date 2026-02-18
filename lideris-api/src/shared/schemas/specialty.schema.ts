import { SchemaFactory, Schema, Prop } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { SpecialityDomain } from '@shared/enum/speciality.enum';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Company } from './company.schema';

export type SpecialtyDocument = HydratedDocument<Specialty>;

@Schema({
  timestamps: true,
  collection: 'specialties',
})
export class Specialty {
  @ApiProperty({
    description: 'Unique specialty code (3-10 characters)',
    type: String,
    required: true,
    example: 'CARD',
  })
  @Prop({
    type: String,
    required: true,
    uppercase: true,
  })
  code: string;

  @ApiProperty({
    description: 'Full name of the specialty',
    type: String,
    required: true,
    example: 'Cardiology',
  })
  @Prop({
    type: String,
    required: true,
  })
  name: string;

  @ApiProperty({
    description: 'Detailed description of the specialty',
    type: String,
    required: false,
    example: 'Medical specialty dealing with heart disorders',
  })
  @Prop({
    type: String,
    required: false,
    default: '',
  })
  description?: string;

  @ApiProperty({
    description: 'Domain classification (clinical, nonclinical, administrative)',
    type: SpecialityDomain,
    required: true,
    enum: SpecialityDomain,
  })
  @Prop({
    type: String,
    required: true,
    enum: SpecialityDomain,
  })
  domain: SpecialityDomain;

  @ApiProperty({
    description: 'For CLINICAL specialties: Whether it requires surgical facilities',
    type: Boolean,
    required: false,
    example: true,
  })
  @Prop({
    type: Boolean,
    required: false,
    default: false,
  })
  requiresOperatingRoom?: boolean;

  @ApiProperty({
    description: 'Company registering the service',
    type: SchemaTypes.ObjectId,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    description: 'Whether the specialty is currently active',
    type: Boolean,
    required: false,
    default: true,
    example: true,
  })
  @Prop({
    type: Boolean,
    required: false,
    default: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Date when the specialty was deleted',
    type: Date,
    required: false,
    example: new Date(),
  })
  @Prop({
    type: Date,
  })
  deletedAt?: Date;
}

export const SpecialtySchema = SchemaFactory.createForClass(Specialty);

SpecialtySchema.index({ code: 1, companyId: 1 }, { unique: true });
SpecialtySchema.index({ domain: 1 });
SpecialtySchema.index({ isActive: 1 });
SpecialtySchema.index({ clinicalType: 1 });
SpecialtySchema.index({ serviceCategory: 1 });
SpecialtySchema.index({ functionalArea: 1 });
