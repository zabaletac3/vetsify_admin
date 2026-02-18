import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Department } from '@shared/schemas/deparment.schema';

import { Warehouse } from './warehouse.schema';
import { Product } from './product.schema';

export type InventoryLotsDocument = HydratedDocument<InventoryLots>;

@Schema({ collection: 'inventory_lots', timestamps: true })
export class InventoryLots {
  @Prop({ type: SchemaTypes.ObjectId, ref: Product.name, required: true })
  productId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: Warehouse.name, required: false })
  warehouseId?: Types.ObjectId;

  @Prop({ type: String, required: false })
  slot?: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: false })
  departmentId?: Types.ObjectId;

  @Prop({ type: String, required: true })
  batchNumber: string;

  @Prop({ type: Date, required: true })
  expirationDate: Date;

  @Prop({ type: Number, required: true })
  quantity: number;
}

export const InventoryLotsSchema = SchemaFactory.createForClass(InventoryLots);
