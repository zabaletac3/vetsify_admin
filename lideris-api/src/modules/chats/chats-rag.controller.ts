import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpException,
  Version,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ProcessPdfUrlDto } from '@shared/services/embeddings.service';

import { ChatsRAGService, SendMessageDto } from './chats-rag.service';

export class SendRAGMessageDto {
  chatRoomId: string;
  content: string;
  userId: string;
  userName: string;
  companyId?: string;
  modules?: string[];
}

@ApiTags('chats-rag')
@ApiBearerAuth()
@Controller('chats-rag')
export class ChatsRAGController {
  constructor(private readonly chatsRAGService: ChatsRAGService) {}

  @Post('send-message')
  @ApiOperation({ summary: 'Envía un mensaje con RAG (Retrieval-Augmented Generation)' })
  @ApiResponse({ status: 200, description: 'Mensaje enviado exitosamente' })
  async sendMessage(@Body() sendMessageDto: SendRAGMessageDto) {
    try {
      const result = await this.chatsRAGService.sendMessage(sendMessageDto);

      return {
        success: true,
        message: 'Mensaje enviado exitosamente',
        data: {
          userMessage: result.message,
          aiResponse: result.aiResponse,
        },
      };
    } catch (error) {
      throw new HttpException(
        `Error enviando mensaje: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Get('stats/:chatRoomId')
  @ApiOperation({ summary: 'Obtiene estadísticas de una conversación' })
  @ApiResponse({ status: 200, description: 'Estadísticas obtenidas exitosamente' })
  async getConversationStats(@Param('chatRoomId') chatRoomId: string) {
    try {
      const stats = await this.chatsRAGService.getConversationStats(chatRoomId);

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      throw new HttpException(
        `Error obteniendo estadísticas: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Get('relevant-chunks')
  @ApiOperation({ summary: 'Obtiene chunks relevantes para una consulta' })
  @ApiResponse({ status: 200, description: 'Chunks relevantes obtenidos exitosamente' })
  async getRelevantChunks(
    @Query('query') query: string,
    @Query('companyId') companyId?: string,
    @Query('modules') modules?: string,
  ) {
    try {
      const modulesArray = modules ? modules.split(',') : undefined;

      const chunks = await this.chatsRAGService.getRelevantChunks(query, companyId, modulesArray);

      return {
        success: true,
        data: chunks,
        count: chunks.length,
      };
    } catch (error) {
      throw new HttpException(
        `Error obteniendo chunks relevantes: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
