import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { SchemaTypes, Types } from 'mongoose';

import { User } from '../user.schema';

@Schema({ timestamps: true })
export class AuditLogs {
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
    example: 'note',
  })
  @Prop({ type: String, required: true })
  note: string;
}
