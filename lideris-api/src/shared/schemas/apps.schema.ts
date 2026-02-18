import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument } from 'mongoose';

export type AppsDocument = HydratedDocument<Apps>;

@Schema({
  timestamps: true,
  collection: 'apps',
})
export class Apps {
  @ApiProperty({ type: String, required: true, example: 'Human Resources' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: false, example: 'Human Resources administration' })
  @Prop({ type: String, required: false })
  description: string;

  @Prop({ type: Date, required: false })
  deletedAt: Date;
}

export const AppsSchema = SchemaFactory.createForClass(Apps);
