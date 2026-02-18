import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { SchemaTypes, Types } from 'mongoose';

import { User } from '../user.schema';

@Schema({ timestamps: true })
export class Documents {
  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, auto: true })
  _id?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  userId: Types.ObjectId;

  @ApiProperty({
    type: Date,
    example: new Date().toISOString(),
  })
  @Prop({ type: Date, default: Date.now })
  date: Date;

  @ApiProperty({
    type: String,
    example: 'www.documents.com/example.pdf',
  })
  @Prop({ type: String, required: true })
  document: string;

  @ApiProperty({
    type: String,
    example: 'example',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    type: String,
    example: 'Document example for supplier',
  })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  startDate: Date;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  endDate: Date;
}
