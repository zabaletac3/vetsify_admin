import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export type WarehouseDocument = HydratedDocument<Warehouse>;

@Schema({ collection: 'warehouses', timestamps: true })
export class Warehouse {
  @ApiProperty({ description: 'Warehouse name', example: 'Warehouse 1' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ description: 'Warehouse code', example: 'W1' })
  @Prop({ type: String, required: false, unique: true })
  code?: string;

  @ApiProperty({ description: 'Company id', example: '68264875b1cc28b95b3b6daa' })
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ description: 'Warehouse location', example: '123 Main St, Anytown, USA' })
  @Prop({ type: String, required: true })
  location: string;

  @ApiProperty({ description: 'Warehouse capacity', example: 1000 })
  @Prop({ type: Number, required: true })
  capacity: number;

  @ApiProperty({ description: 'Storage type', example: 'FRIGORIFICO' })
  @Prop({ type: String, required: true })
  storageType: string;

  @ApiProperty({ description: 'Temperature controlled', example: true })
  @Prop({ type: Boolean, required: false, default: false })
  temperatureControlled: boolean;

  @ApiProperty({ description: 'Active', example: true })
  @Prop({ type: Boolean, required: false, default: true })
  active: boolean;

  @ApiProperty({ description: 'Slots', example: ['1', '2', '3'] })
  @Prop({ type: [String], required: false, default: [] })
  slots?: string[];

  @ApiProperty({ description: 'Deleted at', example: new Date() })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const WarehouseSchema = SchemaFactory.createForClass(Warehouse);
