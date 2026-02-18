import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Product } from '@shared/schemas/product.schema';
import { Department } from '@shared/schemas/deparment.schema';

import { MovementType } from '../../modules/inventory/inventory.enum';

import { Warehouse } from './warehouse.schema';
import { InventoryLots } from './inventory-lots.schema';

export type InventoryDocument = HydratedDocument<Inventory>;
export type InventoryMovementDocument = HydratedDocument<InventoryMovement>;

@Schema({ collection: 'inventory_movements', timestamps: true })
export class InventoryMovement {
  @ApiProperty({ description: 'Product ID', type: String })
  @Prop({ type: SchemaTypes.ObjectId, ref: Product.name, required: true })
  productId: Types.ObjectId;

  @ApiProperty({ description: 'Warehouse ID', type: String })
  @Prop({ type: SchemaTypes.ObjectId, ref: Warehouse.name, required: false })
  warehouseId?: Types.ObjectId;

  @ApiProperty({ description: 'Department ID', type: String })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: false })
  departmentId?: Types.ObjectId;

  @ApiProperty({
    description: 'Movement type',
    enum: MovementType,
    example: MovementType.In,
  })
  @Prop({ type: String, enum: MovementType, required: true })
  type: MovementType;

  @ApiProperty({ description: 'Quantity moved', example: 10 })
  @Prop({ type: Number, required: true, default: 0 })
  quantity: number;

  @ApiProperty({ description: 'Lot number', required: false })
  @Prop({ type: String, required: false })
  batchNumber?: string;

  @ApiProperty({ description: 'Movement reason', required: false })
  @Prop({ type: String, required: false })
  reason?: string;

  @ApiProperty({ description: 'Reference document', required: false })
  @Prop({ type: String, required: false })
  reference?: string;

  @ApiProperty({ description: 'Expiration date', required: false })
  @Prop({ type: Date, required: false })
  expirationDate?: Date;

  @ApiProperty({ description: 'User that performed the movement', required: false })
  @Prop({ type: String, required: false })
  performedBy?: string;
}

@Schema({ collection: 'inventory', timestamps: true })
export class Inventory {
  @ApiProperty({
    description: 'The product reference',
    type: String,
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Product.name, required: true })
  productId: Types.ObjectId;

  @ApiProperty({
    description: 'Warehouse ID',
    type: String,
    required: false,
    example: '507f1f77bcf86cd799439011',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Warehouse.name, required: false })
  warehouseId?: Types.ObjectId;

  @ApiProperty({
    description: 'Departament I D',
    type: String,
    required: false,
    example: '507f1f77bcf86cd799439011',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: false })
  departmentId?: Types.ObjectId;

  // @ApiProperty({
  //   description: 'Slot',
  //   type: String,
  //   required: false,
  //   example: '1',
  // })
  // @Prop({ type: String, required: false })
  // slot?: string;

  @ApiProperty({
    description: 'Current stock quantity',
    type: Number,
    required: true,
    example: 100,
  })
  @Prop({ type: Number, required: true, min: 0, default: 0 })
  stock: number;

  @ApiProperty({
    description: 'Minimum stock level for alerts',
    type: Number,
    required: false,
    example: 10,
  })
  @Prop({ type: Number, required: false, min: 0, default: 0 })
  reserved?: number;

  @ApiProperty({
    description: 'Maximum stock level',
    type: Number,
    required: false,
    example: 1000,
  })
  @Prop({ type: Number, required: false, min: 0 })
  available?: number;

  @ApiProperty({
    description: 'Location in warehouse',
    type: String,
    required: false,
    example: 'winery 1',
  })
  @Prop({ type: Number, required: false, min: 0 })
  minimumStockAlert?: number;

  @ApiProperty({
    description: 'Batch number for tracking',
    type: String,
    required: false,
    example: 'BATCH-2023-001',
  })
  @Prop({ type: String, required: false })
  batchNumber?: string;

  @ApiProperty({
    description: 'Expiration date for the batch',
    type: Date,
    required: false,
    example: '2024-12-31',
  })
  @Prop({ type: Date, required: false })
  batchExpirationDate?: Date;

  @ApiProperty({
    description: 'Inventory status',
    type: Boolean,
    required: false,
    example: true,
  })
  @Prop({ type: Boolean, default: true })
  isActive?: boolean;

  @ApiProperty({
    description: 'The date the inventory was deleted',
    type: Date,
    required: false,
    example: '2023-01-15',
  })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const InventorySchema = SchemaFactory.createForClass(Inventory);
export const InventoryMovementSchema = SchemaFactory.createForClass(InventoryMovement);

InventorySchema.index({ productId: 1 }, { unique: true });
InventorySchema.index({ isActive: 1 });

InventoryMovementSchema.index({ productId: 1 });

InventorySchema.virtual('movementHistory', {
  ref: InventoryMovement.name,
  localField: 'productId',
  foreignField: 'productId',
  justOne: false,
});

InventorySchema.virtual('lots', {
  ref: InventoryLots.name,
  localField: 'productId',
  foreignField: 'productId',
  justOne: false,
});

InventorySchema.set('toJSON', { virtuals: true });
InventorySchema.set('toObject', { virtuals: true });
