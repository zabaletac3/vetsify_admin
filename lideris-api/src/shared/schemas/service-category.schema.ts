import { Prop, SchemaFactory, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Company } from './company.schema';

export type ServiceCategoryDocument = HydratedDocument<ServiceCategory>;

@Schema({
  collection: 'services_categories',
  timestamps: true,
})
export class ServiceCategory {
  @ApiProperty({
    description: 'The name of the category',
    type: String,
    required: true,
    example: 'Medical Services',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    description: 'The description of the category',
    type: String,
    required: false,
  })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({
    description: 'Company registering the service',
    type: SchemaTypes.ObjectId,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: true,
    description: 'Indicates if the service is currently active and available for use',
  })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: boolean;

  @ApiProperty({
    description: 'The deleted at of the category',
    type: Date,
    required: false,
    example: '2021-01-01',
  })
  @Prop({ type: Date, default: null })
  deletedAt: Date;
}

export const ServiceCategorySchema = SchemaFactory.createForClass(ServiceCategory);

ServiceCategorySchema.index({ companyId: 1, name: 1 }, { unique: true });
