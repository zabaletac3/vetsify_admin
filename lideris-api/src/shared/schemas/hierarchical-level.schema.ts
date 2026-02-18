import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Company } from './company.schema';
import { User } from './user.schema';
import { Position } from './position.schema';

export type HierarchicalLevelDocument = HydratedDocument<HierarchicalLevel>;

@Schema({
  timestamps: true,
  collection: 'hierarchical_levels',
})
export class HierarchicalLevel {
  @ApiProperty({ type: SchemaTypes.ObjectId, required: true, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'Admin' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'Admin' })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ type: Number, required: true, example: 1 })
  @Prop({ type: Number, required: true, min: 0 })
  order: number;

  @ApiProperty({ type: Boolean, required: false, example: true })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: boolean;

  @ApiProperty({ type: [String], required: false, example: ['Competency 1', 'Competency 2'] })
  @Prop({ type: [String], required: false, default: [] })
  competencies: string[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['Responsibility 1', 'Responsibility 2'],
  })
  @Prop({ type: [String], required: false, default: [] })
  responsibilities: string[];

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: ['682b76e69a961be3f38ab49d', '682b76e69a961be3f38ab49d'],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Position.name, required: false, default: [] })
  positions?: Types.ObjectId[];

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: ['682b76e69a961be3f38ab49d', '682b76e69a961be3f38ab49d'],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: User.name, required: false, default: [] })
  users?: Types.ObjectId[];

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const HierarchicalLevelSchema = SchemaFactory.createForClass(HierarchicalLevel);
