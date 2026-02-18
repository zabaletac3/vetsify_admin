import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { ChatRoomType } from '@shared/enum/chat.enum';

import { User } from './user.schema';

export type ChatRoomDocument = HydratedDocument<ChatRoom>;
export class ReadBy {
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
  })
  userId: User;

  @Prop({
    type: Date,
  })
  readDate: Date;
}

export class MutedUser {
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
  })
  userId: User;

  @Prop({
    type: Boolean,
    default: false,
  })
  isMuted: boolean;
}

@Schema({
  timestamps: true,
  collection: 'chat_rooms',
})
export class ChatRoom {
  @ApiProperty({
    description: 'The image of the chat room',
    type: String,
    required: false,
  })
  @Prop({ type: String, required: false })
  ChatRoomImage: string;

  @ApiProperty({
    type: String,
    description: 'The name of the chat room',
    example: 'Room 1',
    required: true,
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    description: 'The description of the chat room',
    example: 'This is a description of the chat room',
    required: false,
  })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({
    type: [String],
    description: 'The participants of the chat room',
    example: ['6773006875657d822d01394a', '6773006875657d822d01394b', '6773006875657d822d01394c'],
  })
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: User.name }], required: true })
  participants: Types.ObjectId[];

  @ApiProperty({
    description: 'The last message timestamp of the chat room',
    example: '2021-01-01T00:00:00.000Z',
  })
  @Prop({ type: Date, required: true })
  lastMessageAt: Date;

  @ApiProperty({
    description: 'The type of the chat room',
    type: String,
    enum: ChatRoomType,
    default: ChatRoomType.PRIVATE,
  })
  @Prop({ type: String, required: true, enum: ChatRoomType, example: ChatRoomType.PRIVATE })
  chatRoomType: ChatRoomType;

  @Prop({ type: Boolean, required: true, default: true })
  active: boolean;

  @Prop({ type: [{ type: ReadBy }], default: [] })
  readBy: ReadBy[];

  @Prop({ type: [{ type: MutedUser }], default: [] })
  mutedUsers: MutedUser[];

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date(),
  })
  @Prop({ type: Date, required: false })
  deletedAt: Date;
}

export const ChatRoomSchema = SchemaFactory.createForClass(ChatRoom);

ChatRoomSchema.index({ ChatRoomType: 1, participants: 1 });
