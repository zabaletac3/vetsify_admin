import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@shared/schemas/user.schema';
import { Types, SchemaTypes } from 'mongoose';

import { SupportDocumentType } from '../enums/payment.enum';

@Schema({ _id: false })
export class SupportDocument {
  @ApiProperty({ type: Types.ObjectId, required: true })
  @Prop({ type: SchemaTypes.ObjectId, auto: true })
  _id?: Types.ObjectId;

  @ApiProperty({ type: String, enum: SupportDocumentType, required: true })
  @Prop({ type: String, enum: SupportDocumentType, required: true })
  documentType: SupportDocumentType;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  documentUrl: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  documentName?: string;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true, default: Date.now })
  uploadedAt: Date;

  @ApiProperty({ type: Types.ObjectId, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  uploadedBy?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  notes?: string;
}
