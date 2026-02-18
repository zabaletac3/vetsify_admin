import { Controller, Get, Post, Body, Query, Request, Version, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import PaginationDto from '@shared/dtos/pagination.dto';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { ChatMessage } from '@shared/schemas/chat-message.schema';
import { CreateMessageDto } from '@shared/dtos/chat/create-message.dto';
import { ChatRoom } from '@shared/schemas/chat-room.schema';

import { ChatsService } from './chats.service';

@ApiTags('chats')
@Controller('chats')
@ApiBearerAuth()
export class ChatsController {
  constructor(private readonly chatsService: ChatsService) {}

  @Get('list-rooms')
  @Version('1')
  @ApiOperation({ summary: 'Obtener todas las salas del usuario' })
  @ApiResponse({
    status: 200,
    description: 'Lista de salas obtenida exitosamente',
    type: [ChatRoom],
  })
  @ApiResponse({ status: 400, description: 'Error en la solicitud' })
  async getRooms(@Query() paginationDto: PaginationDto, @Request() req: AuthenticatedRequest) {
    const userId = req.user?.id || req.user?._id;

    return await this.chatsService.findAllRoomsByUserId(paginationDto, userId);
  }

  @Post('create-message')
  @Version('1')
  @ApiOperation({ summary: 'Enviar un mensaje a una sala' })
  @ApiResponse({ status: 201, description: 'Mensaje enviado exitosamente', type: ChatMessage })
  @ApiResponse({ status: 400, description: 'Error en la solicitud' })
  async sendMessage(
    @Body()
    createMessageDto: CreateMessageDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userData = req.user;

    return await this.chatsService.sendMessage(createMessageDto, userData);
  }

  @Get('list-messages')
  @Version('1')
  @ApiOperation({ summary: 'Obtener todos los mensajes de una sala' })
  @ApiResponse({
    status: 200,
    description: 'Lista de mensajes obtenida exitosamente',
    type: [ChatMessage],
  })
  @ApiResponse({ status: 400, description: 'Error en la solicitud' })
  async getMessages(@Query('roomId') roomId: string, @Query() paginationDto: PaginationDto) {
    return await this.chatsService.findAllMessagesByRoomId(roomId, paginationDto);
  }
}
