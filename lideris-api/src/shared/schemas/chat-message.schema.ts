import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { ChatMessageStatus, ChatMessageType } from '@shared/enum/chat.enum';

import { User } from './user.schema';
import { ChatRoom } from './chat-room.schema';

export type ChatMessageDocument = HydratedDocument<ChatMessage>;

@Schema({
  timestamps: true,
  collection: 'chat_messages',
})
export class ChatMessage {
  @ApiProperty({
    type: String,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: ChatRoom.name, required: true })
  chatRoomId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    example: ChatMessageType.TEXT,
  })
  @Prop({ type: String, required: true, enum: ChatMessageType, example: ChatMessageType.TEXT })
  type: ChatMessageType;

  @ApiProperty({
    type: String,
    required: true,
    example: ChatMessageStatus.SENDING,
  })
  @Prop({
    type: String,
    required: true,
    enum: ChatMessageStatus,
    example: ChatMessageStatus.SENDING,
  })
  status: ChatMessageStatus;

  @ApiProperty({
    type: String,
    required: true,
    example: 'This is a test message',
  })
  @Prop({ type: String, required: true, example: 'This is a test message' })
  content: string;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: ChatMessage.name })
  replyTo?: Types.ObjectId;

  @ApiProperty({
    type: [String],
    required: false,
    example: [new Types.ObjectId()],
  })
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: User.name }], default: [] })
  readBy: Types.ObjectId[];

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date(),
  })
  @Prop({ type: Date })
  readAt?: Date;

  @ApiProperty({
    type: [String],
    required: false,
    example: [new Types.ObjectId()],
  })
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: User.name }], default: [] })
  deliveredTo: Types.ObjectId[];

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date(),
  })
  @Prop({ type: Date })
  deliveredAt?: Date;

  @ApiProperty({
    type: Object,
    required: false,
    example: {
      fileName: 'test.jpg',
      fileSize: 100,
      mimeType: 'image/jpeg',
      thumbnail: 'test.jpg',
      duration: 100,
      dimensions: { width: 100, height: 100 },
      aiModel: 'test',
      aiTokens: 100,
      aiCost: 100,
      isEdited: false,
      editedAt: new Date(),
      isDeleted: false,
      deletedAt: new Date(),
      deletedBy: new Types.ObjectId(),
    },
  })
  @Prop({ type: Object })
  metadata?: {
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
    thumbnail?: string;
    duration?: number;
    dimensions?: { width: number; height: number };
    aiModel?: string;
    aiTokens?: number;
    aiCost?: number;
    isEdited?: boolean;
    editedAt?: Date;
    isDeleted?: boolean;
    deletedAt?: Date;
    deletedBy?: string;
  };

  @ApiProperty({
    type: [Object],
    required: false,
    example: [{ emoji: '👍', userId: new Types.ObjectId(), createdAt: new Date() }],
  })
  @Prop({ type: [{ type: Object }] })
  reactions?: Array<{
    emoji: string;
    userId: string;
    createdAt: Date;
  }>;

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date(),
  })
  @Prop({ type: Date })
  deletedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
  })
  @Prop({ type: String, ref: 'User' })
  deletedBy?: string;

  @ApiProperty({
    type: Object,
    required: false,
    example: { model: 'test', tokens: 100, cost: 100, processingTime: 100, systemPrompt: 'test' },
  })
  @Prop({ type: Object })
  aiContext?: {
    model: string;
    tokens: number;
    cost: number;
    processingTime: number;
    systemPrompt?: string;
  };

  @ApiProperty({
    type: [String],
    required: false,
    example: [new Types.ObjectId()],
  })
  @Prop({ type: [{ type: String }] })
  mentions?: string[];

  @ApiProperty({
    type: Object,
    required: false,
    example: {
      parentMessageId: new Types.ObjectId(),
      threadMessages: [new Types.ObjectId()],
      isResolved: false,
    },
  })
  @Prop({ type: Object })
  thread?: {
    parentMessageId: Types.ObjectId;
    threadMessages: Types.ObjectId[];
    isResolved: boolean;
  };
}

export const ChatMessageSchema = SchemaFactory.createForClass(ChatMessage);

// RESPETEN LA PUTA INDEXACION, TENKIU
ChatMessageSchema.index({ roomId: 1, createdAt: -1 });
ChatMessageSchema.index({ senderId: 1, createdAt: -1 });
ChatMessageSchema.index({ roomId: 1, type: 1 });
ChatMessageSchema.index({ 'metadata.isDeleted': 1, roomId: 1 });
ChatMessageSchema.index({ readBy: 1 });
ChatMessageSchema.index({ 'thread.parentMessageId': 1 });
ChatMessageSchema.index({ lastMessageAt: -1 });
ChatMessageSchema.index({ createdAt: -1 });
