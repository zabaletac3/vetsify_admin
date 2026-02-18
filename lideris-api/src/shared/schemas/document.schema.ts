import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { User } from './user.schema';

export type DocumentDocument = HydratedDocument<Document>;

@Schema({
  timestamps: true,
  collection: 'documents',
})
export class Document {
  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'documento1.pdf' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'Documento de prueba' })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ type: String, required: false, example: 'Justificación del documento' })
  @Prop({ type: String, required: false })
  justification?: string;

  @ApiProperty({ type: String, required: true, example: 'https://www.s3.com/documento1.pdf' })
  @Prop({ type: String, required: true })
  link: string;

  @ApiProperty({ type: String, required: false, example: '1024' })
  @Prop({ type: String, required: false })
  size: string;

  @ApiProperty({ type: [Types.ObjectId], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Document', required: false })
  documentIds?: Types.ObjectId[];

  @ApiProperty({ type: Boolean, required: false, example: false })
  @Prop({ type: Boolean, required: false, default: false })
  isPinned?: boolean;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  pinnedAt?: Date;
}

export const DocumentSchema = SchemaFactory.createForClass(Document);
