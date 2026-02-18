import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Apps } from './apps.schema';

export type ParentsDocument = HydratedDocument<Parents>;

@Schema({
  timestamps: true,
  collection: 'parents',
})
export class Parents {
  @ApiProperty({ type: String, required: true, example: 'Human Resources' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: false, example: 'Human Resources administration' })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '6773006875657d822d01394a' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Apps.name, required: false })
  app?: Types.ObjectId;

  @Prop({ type: Date, required: false })
  deletedAt: Date;
}

export const ParentsSchema = SchemaFactory.createForClass(Parents);
