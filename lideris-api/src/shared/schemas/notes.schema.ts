import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { User } from './user.schema';

export type NotesDocument = HydratedDocument<Notes>;

@Schema({
  timestamps: true,
  collection: 'notes',
})
export class Notes {
  @ApiProperty({ type: SchemaTypes.ObjectId, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  createdBy: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'Note of the purchase order' })
  @Prop({ type: String, required: true })
  note: string;

  @Prop({ type: Date, required: false })
  deletedAt: Date;
}

export const NotesSchema = SchemaFactory.createForClass(Notes);
