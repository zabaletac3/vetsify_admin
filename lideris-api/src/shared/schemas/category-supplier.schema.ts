import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, Types } from 'mongoose';
import { CategoryStatus, CategoryType } from '@shared/enum/categories-suppliers.enum';

export type SupplierCategoryDocument = HydratedDocument<SupplierCategory>;

@Schema({ timestamps: true, collection: 'supplier_categories' })
export class SupplierCategory {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true, unique: true })
  name: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ enum: CategoryType, default: CategoryType.PRODUCT })
  @Prop({ type: String, enum: CategoryType, default: CategoryType.PRODUCT })
  type: CategoryType;

  @ApiProperty({ enum: CategoryStatus, default: CategoryStatus.ACTIVE })
  @Prop({ type: String, enum: CategoryStatus, default: CategoryStatus.ACTIVE })
  status: CategoryStatus;

  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: Types.ObjectId, ref: 'Company', required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, default: null })
  deletedAt?: Date;
}

export const SupplierCategorySchema = SchemaFactory.createForClass(SupplierCategory);
SupplierCategorySchema.index({ name: 1 }, { unique: true });
