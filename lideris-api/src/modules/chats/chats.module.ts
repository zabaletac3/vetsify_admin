import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { ChatMessage, ChatMessageSchema } from '@shared/schemas/chat-message.schema';
import { ChatAIService } from '@shared/services/chat-ai.service';
import { ChatRoom, ChatRoomSchema } from '@shared/schemas/chat-room.schema';
import { OpenAPIProvider } from '@shared/providers/open-api.provider';
import { EmbeddingsService } from '@shared/services/embeddings.service';
import { KnowlegeChunk, KnowlegeChunkSchema } from '@shared/schemas/knowlege-chunk.schema';
import { ChatAIRAGService } from '@shared/services/chat-ai-rag.service';
import { RetrieverService } from '@shared/services/retriever.service';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Parents, ParentsSchema } from '@shared/schemas/parents.schema';

import { ChatsService } from './chats.service';
import { ChatsGateway } from './chats.gateway';
import { ChatsController } from './chats.controller';
import { ChatsRAGService } from './chats-rag.service';
import { ChatsRAGController } from './chats-rag.controller';

@Module({
  imports: [
    JwtModule,
    MongooseModule.forFeature([
      {
        name: ChatMessage.name,
        schema: ChatMessageSchema,
      },
      {
        name: ChatRoom.name,
        schema: ChatRoomSchema,
      },
      {
        name: KnowlegeChunk.name,
        schema: KnowlegeChunkSchema,
      },
      {
        name: User.name,
        schema: UserSchema,
      },
      {
        name: Parents.name,
        schema: ParentsSchema,
      },
    ]),
  ],
  controllers: [ChatsController, ChatsRAGController],
  providers: [
    ChatsGateway,
    ChatsService,
    ChatsRAGService,
    ChatAIService,
    ChatAIRAGService,
    RetrieverService,
    OpenAPIProvider,
    EmbeddingsService,
  ],
})
export class ChatsModule {}
