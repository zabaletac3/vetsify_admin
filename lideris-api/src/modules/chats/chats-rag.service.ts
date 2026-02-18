import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ChatMessage, ChatMessageDocument } from '@shared/schemas/chat-message.schema';
import { ChatRoom, ChatRoomDocument } from '@shared/schemas/chat-room.schema';
import { ChatAIRAGService, ChatAIRAGResponse } from '@shared/services/chat-ai-rag.service';
import { ChatMessageType, ChatMessageStatus } from '@shared/enum/chat.enum';

export interface SendMessageDto {
  chatRoomId: string;
  content: string;
  userId: string;
  userName: string;
  companyId?: string;
  modules?: string[];
}

@Injectable()
export class ChatsRAGService {
  private readonly logger = new Logger(ChatsRAGService.name);

  constructor(
    @InjectModel(ChatMessage.name) private readonly chatMessageModel: Model<ChatMessageDocument>,
    @InjectModel(ChatRoom.name) private readonly chatRoomModel: Model<ChatRoomDocument>,
    private readonly chatAIRAGService: ChatAIRAGService,
  ) {}

  /**
   * Envía un mensaje con RAG (Retrieval-Augmented Generation)
   */
  async sendMessage(sendMessageDto: SendMessageDto): Promise<{
    message: ChatMessageDocument;
    aiResponse: ChatAIRAGResponse;
  }> {
    const { chatRoomId, content, userId, userName, companyId, modules } = sendMessageDto;

    try {
      // 1. Guardar mensaje del usuario
      const userMessage = await this.chatMessageModel.create({
        chatRoomId: new Types.ObjectId(chatRoomId),
        userId: new Types.ObjectId(userId),
        content,
        type: ChatMessageType.TEXT,
        status: ChatMessageStatus.SENT,
        aiContext: {
          model: 'user-message',
          tokens: 0,
          cost: 0,
          processingTime: 0,
        },
      });

      // 2. Obtener historial de conversación
      const conversationHistory = await this.getConversationHistory(chatRoomId);

      // 3. Generar respuesta con RAG
      const aiResponse = await this.chatAIRAGService.generateChatResponse(
        content,
        conversationHistory,
        {
          userId,
          userName,
          companyId,
          modules,
        },
      );

      // 4. Guardar respuesta de IA
      const aiMessage = await this.chatMessageModel.create({
        chatRoomId: new Types.ObjectId(chatRoomId),
        userId: new Types.ObjectId(), // Crear un ObjectId para AI
        content: aiResponse.content,
        type: ChatMessageType.TEXT,
        status: ChatMessageStatus.SENT,
        aiContext: {
          model: aiResponse.context.model,
          tokens: aiResponse.context.tokens,
          cost: aiResponse.context.cost,
          processingTime: aiResponse.context.processingTime,
          systemPrompt: 'RAG-enabled chat assistant',
        },
        metadata: {
          retrievedChunks: aiResponse.metadata.retrievedChunks,
          retrievalTime: aiResponse.metadata.retrievalTime,
        },
      });

      // 5. Actualizar timestamp de la sala
      await this.chatRoomModel.findByIdAndUpdate(new Types.ObjectId(chatRoomId), {
        lastMessageAt: new Date(),
      });

      this.logger.log(`Mensaje procesado con RAG para sala ${chatRoomId}`);

      return {
        message: userMessage,
        aiResponse,
      };
    } catch (error) {
      this.logger.error('Error enviando mensaje con RAG:', error);
      throw error;
    }
  }

  /**
   * Obtiene el historial de conversación de una sala
   */
  private async getConversationHistory(chatRoomId: string): Promise<
    Array<{
      role: 'user' | 'assistant';
      content: string;
      timestamp: Date;
    }>
  > {
    const messages = await this.chatMessageModel
      .find({ chatRoomId: new Types.ObjectId(chatRoomId) })
      .sort({ createdAt: 1 })
      .limit(20) // Últimos 20 mensajes
      .lean();

    return messages.map((msg) => ({
      role: this.isAIMessage(msg) ? 'assistant' : 'user',
      content: msg.content,
      timestamp: new Date(),
    }));
  }

  /**
   * Determina si un mensaje es de IA basado en el contexto
   */
  private isAIMessage(msg: any): boolean {
    // Verificar si tiene contexto de IA o si el userId es especial
    return !!(msg.aiContext?.model && msg.aiContext.model !== 'user-message');
  }

  /**
   * Obtiene estadísticas de una conversación
   */
  async getConversationStats(chatRoomId: string): Promise<{
    totalMessages: number;
    userMessages: number;
    aiMessages: number;
    avgProcessingTime: number;
    totalRetrievalTime: number;
  }> {
    const messages = await this.chatMessageModel
      .find({ chatRoomId: new Types.ObjectId(chatRoomId) })
      .lean();

    const userMessages = messages.filter((msg) => !this.isAIMessage(msg));
    const aiMessages = messages.filter((msg) => this.isAIMessage(msg));

    const totalProcessingTime = aiMessages.reduce((sum, msg) => {
      return sum + (msg.aiContext?.processingTime || 0);
    }, 0);

    const totalRetrievalTime = aiMessages.reduce((sum, msg) => {
      return sum + (msg.metadata?.duration || 0);
    }, 0);

    return {
      totalMessages: messages.length,
      userMessages: userMessages.length,
      aiMessages: aiMessages.length,
      avgProcessingTime: aiMessages.length > 0 ? totalProcessingTime / aiMessages.length : 0,
      totalRetrievalTime,
    };
  }

  /**
   * Obtiene chunks relevantes para una consulta específica
   */
  async getRelevantChunks(
    query: string,
    companyId?: string,
    modules?: string[],
  ): Promise<
    Array<{
      text: string;
      docId: string;
      source?: string;
      page?: number;
      score: number;
    }>
  > {
    try {
      const chunks = await this.chatAIRAGService['retrieverService'].retrieve({
        query,
        companyId,
        modules,
        topK: 5,
        model: 'text-embedding-3-small',
      });

      return chunks.map((chunk) => ({
        text: chunk.text,
        docId: chunk.docId,
        source: chunk.source,
        page: chunk.page,
        score: chunk.score,
      }));
    } catch (error) {
      this.logger.error('Error obteniendo chunks relevantes:', error);

      return [];
    }
  }
}
