import { Prop, SchemaFactory, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Company } from './company.schema';

export type ProductCategoryDocument = HydratedDocument<ProductCategory>;

@Schema({
  collection: 'product-categories',
  timestamps: true,
})
export class ProductCategory {
  @ApiProperty({
    description: 'The name of the category',
    type: String,
    required: true,
    example: 'Electronics',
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
    description: 'The company id of the category',
    type: String,
    required: true,
    example: '67ffce197299624d3983fe62',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    description: 'The required fields of the category',
    type: [String],
    required: false,
    example: ['name', 'invimaCode'],
  })
  @Prop({ type: [String], required: false })
  requiredFields: string[];

  @ApiProperty({
    description: 'The deleted at of the category',
    type: Date,
    required: false,
    example: '2021-01-01',
  })
  @Prop({ type: Date, default: null })
  deletedAt: Date;
}

export const ProductCategorySchema = SchemaFactory.createForClass(ProductCategory);

ProductCategorySchema.index({ companyId: 1, name: 1 }, { unique: true });
