import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, HydratedDocument } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';
import {
  NotificationType,
  NotificationPriority,
  NotificationCategory,
} from '@shared/enum/notification.enum';

import { User } from './user.schema';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({
  collection: 'notifications',
  timestamps: true,
})
export class Notification {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  userId: string;

  @ApiProperty({
    type: String,
    enum: NotificationType,
    example: NotificationType.ACCEPTED,
    required: true,
  })
  @Prop({ type: String, enum: NotificationType, required: true })
  type: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  title: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  message: string;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  read: boolean;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  payload: string;

  @ApiProperty({
    type: String,
    enum: NotificationPriority,
    example: NotificationPriority.LOW,
    required: true,
  })
  @Prop({
    type: String,
    enum: NotificationPriority,
    default: NotificationPriority.MEDIUM,
    required: true,
  })
  priority: string;

  @ApiProperty({
    type: String,
    enum: NotificationCategory,
    example: NotificationCategory.PURCHASE_REQUEST,
    required: true,
  })
  @Prop({
    type: String,
    enum: NotificationCategory,
    required: true,
  })
  category: string;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  requiredAction: boolean;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  canTouch: boolean;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false, default: null })
  lastTouchAt: Date;

  //private properties
  createdAt: Date;
  updatedAt: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ userId: 1 });
