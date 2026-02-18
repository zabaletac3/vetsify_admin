import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, Types } from 'mongoose';
import { SchemaTypes } from 'mongoose';

import { User } from './user.schema';

export type HistoryUserLogDocument = HydratedDocument<HistoryUserLog>;

@Schema({
  timestamps: true,
  collection: 'history_user_logs',
})
export class HistoryUserLog {
  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: false })
  userId: Types.ObjectId;

  @ApiProperty({ type: String, required: false, example: '192.168.0.15' })
  @Prop({ type: String, required: false })
  ip: string;

  @ApiProperty({ type: Date, required: false, example: new Date().toISOString() })
  @Prop({ type: Date, required: false })
  authDate: Date;

  @ApiProperty({
    type: String,
    required: false,
    example:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.5993.88 Safari/537.36',
  })
  @Prop({ type: String, required: false })
  webAgent: string;
}

export const HistoryUserLogSchema = SchemaFactory.createForClass(HistoryUserLog);
