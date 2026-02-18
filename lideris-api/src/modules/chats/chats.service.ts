import { Server } from 'socket.io';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ChatMessage } from '@shared/schemas/chat-message.schema';
import { ChatRoom } from '@shared/schemas/chat-room.schema';
import { Model, Types } from 'mongoose';
import { ChatMessageType, ChatMessageStatus, ChatRoomType } from '@shared/enum/chat.enum';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import { SuscribeRoomPayloadDto } from '@shared/dtos/chat/suscribe-room-payload.dto';
import PaginationDto from '@shared/dtos/pagination.dto';
import { ChatAIService } from '@shared/services/chat-ai.service';
import { ChatAIRAGService } from '@shared/services/chat-ai-rag.service';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';

/**
 * Interface para datos de mensaje de chat
 */
interface ChatMessageData {
  roomId: string;
  text: string;
  typeMessage: ChatMessageType;
}

/**
 * Interface para datos de evento de escritura
 */
interface TypingEventData {
  roomId: string;
  userId: string;
}

/**
 * Interface para historial de conversación de IA
 */
interface ConversationHistoryItem {
  role: 'assistant' | 'user';
  content: string;
  timestamp: Date;
}

const MODULE_TRANSLATIONS: Record<string, string> = {
  suppliers: 'Proveedores',
  'purchase-requests': 'Solicitudes de Compra',
  'purchase-order': 'Órdenes de Compra',
  payroll: 'Nómina',
  'pre-purchase-orders': 'Pre-Órdenes de Compra',
  permissions: 'Permisos',
  inventory: 'Inventario',
  products: 'Productos',
  invoices: 'Facturas',
  users: 'Usuarios',
  departments: 'Departamentos',
  positions: 'Cargos',
  reports: 'Reportes',
  notifications: 'Notificaciones',
  documents: 'Documentos',
  payments: 'Pagos',
  chat: 'Chat',
};

/**
 * Servicio principal para la gestión de chats y mensajería
 *
 * @description Maneja la creación de salas de chat, envío de mensajes,
 * respuestas automáticas de IA y notificaciones en tiempo real vía WebSocket
 *
 * @example
 * ```typescript
 * // Inyectar el servicio
 * constructor(private readonly chatsService: ChatsService) {}
 *
 * // Crear una sala de chat
 * const room = await this.chatsService.saveChatByPlanId(payload, userId);
 *
 * // Enviar un mensaje
 * const message = await this.chatsService.sendMessage(messageData, userData);
 * ```
 */
@Injectable()
export class ChatsService {
  /**
   * Instancia del servidor WebSocket para comunicación en tiempo real
   */
  public socket: Server = null;

  /**
   * Logger para el servicio de chats
   */
  private readonly logger = new Logger(ChatsService.name);

  /**
   * ID fijo del asistente de IA
   */
  private readonly AI_ASSISTANT_ID = '68e034613dc2ead3efde63d1';

  /**
   * Límite de mensajes para el historial de conversación de IA
   */
  private readonly AI_CONVERSATION_LIMIT = 10;

  constructor(
    @InjectModel(ChatMessage.name) private readonly chatMessageModel: Model<ChatMessage>,
    @InjectModel(ChatRoom.name) private readonly chatRoomModel: Model<ChatRoom>,
    @InjectModel(Parents.name) private readonly parentModel: Model<ParentsDocument>,
    private readonly chatAIService: ChatAIService,
    private readonly chatAIRAGService: ChatAIRAGService,
  ) {}

  /**
   * Crea una nueva sala de chat o devuelve una existente
   *
   * @description Busca una sala existente para el usuario y tipo especificado.
   * Si no existe, crea una nueva sala con la configuración apropiada.
   *
   * @param payload - Datos de la sala a crear/suscribir
   * @param userId - ID del usuario que se suscribe a la sala
   *
   * @returns Promise<ChatRoom> - La sala de chat existente o recién creada
   *
   * @throws {HttpException} Si ocurre un error al buscar o crear la sala
   *
   * @example
   * ```typescript
   * const room = await this.chatsService.saveChatByPlanId({
   *   roomId: 'room-123',
   *   chatType: ChatRoomType.IA_ASSISTANT
   * }, 'user-456');
   * ```
   */
  async saveChatByPlanId(payload: SuscribeRoomPayloadDto, userId: string): Promise<ChatRoom> {
    try {
      // Buscar sala existente para el usuario y tipo especificado
      const existingRoom = await this.findExistingRoom(userId, payload.chatType);

      if (existingRoom) {
        this.logger.log(
          `Sala existente encontrada: ${(existingRoom as any)._id} para usuario: ${userId}`,
        );

        return existingRoom;
      }

      // Crear nueva sala
      const newRoom = await this.createNewRoom(payload, userId);

      this.logger.log(`Nueva sala creada: ${(newRoom as any)._id} para usuario: ${userId}`);

      return newRoom;
    } catch (error) {
      this.logger.error(`Error al crear/obtener sala para usuario ${userId}:`, error);
      throw new HttpException(
        'Error al crear o obtener la sala de chat',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private translateModules(moduleNames: string[]): string[] {
    return moduleNames.map((name) => MODULE_TRANSLATIONS[name] || name);
  }

  /**
   * Busca una sala existente para el usuario y tipo especificado
   *
   * @private
   * @param userId - ID del usuario
   * @param chatType - Tipo de sala de chat
   * @returns Promise<ChatRoom | null> - Sala encontrada o null
   */
  private async findExistingRoom(userId: string, chatType: ChatRoomType): Promise<ChatRoom | null> {
    return await this.chatRoomModel
      .findOne({
        participants: { $in: [new Types.ObjectId(userId)] },
        chatRoomType: chatType,
        active: true,
      })
      .exec();
  }

  /**
   * Crea una nueva sala de chat
   *
   * @private
   * @param payload - Datos de la sala
   * @param userId - ID del usuario
   * @returns Promise<ChatRoom> - Sala creada
   */
  private async createNewRoom(payload: SuscribeRoomPayloadDto, userId: string): Promise<ChatRoom> {
    const roomData = {
      chatRoomType: payload.chatType,
      name: this.generateRoomName(payload.chatType),
      participants: [new Types.ObjectId(userId)],
      lastMessageAt: new Date(),
      readBy: [],
      mutedUsers: [],
      active: true,
    };

    const newRoom = new this.chatRoomModel(roomData);

    return await newRoom.save();
  }

  /**
   * Genera el nombre apropiado para la sala según su tipo
   *
   * @private
   * @param chatType - Tipo de sala de chat
   * @returns string - Nombre de la sala
   */
  private generateRoomName(chatType: ChatRoomType): string {
    const roomNames = {
      [ChatRoomType.IA_ASSISTANT]: 'IA Assistant',
      [ChatRoomType.PRIVATE]: 'Chat Privado',
      [ChatRoomType.GROUP]: 'Grupo',
      [ChatRoomType.PUBLIC]: 'Chat Público',
    };

    return roomNames[chatType] || 'Chat';
  }

  /**
   * Envía un mensaje a una sala de chat
   *
   * @description Crea y envía un mensaje a la sala especificada, actualiza
   * la sala con la fecha del último mensaje, notifica a los participantes
   * vía WebSocket y genera respuesta automática de IA si es necesario.
   *
   * @param messageData - Datos del mensaje a enviar
   * @param userData - Información del usuario que envía el mensaje
   *
   * @returns Promise<ChatMessage> - El mensaje creado y enviado
   *
   * @throws {HttpException} Si ocurre un error al enviar el mensaje
   *
   * @example
   * ```typescript
   * const message = await this.chatsService.sendMessage({
   *   roomId: 'room-123',
   *   text: 'Hola, ¿cómo estás?',
   *   typeMessage: ChatMessageType.TEXT
   * }, userData);
   * ```
   */
  async sendMessage(messageData: ChatMessageData, userData: IUserDataJWT): Promise<ChatMessage> {
    const userId = this.extractUserId(userData);

    try {
      this.logger.log(`Enviando mensaje de usuario ${userId} a sala ${messageData.roomId}`);

      // Crear y guardar el mensaje
      const newMessage = await this.createAndSaveMessage(messageData, userId);

      // Actualizar sala con último mensaje
      const currentRoom = await this.updateRoomLastMessage(messageData.roomId);

      // Enviar mensaje vía WebSocket (excluyendo al remitente)
      this.emitMessageToRoom(newMessage, currentRoom, userId);

      // Generar respuesta de IA si la sala es de tipo IA_ASSISTANT
      if (this.isAIRoom(currentRoom)) {
        await this.generateAIResponse(messageData, userData, currentRoom);
      }

      // Notificar a todos los participantes sobre el reordenamiento de salas
      await this.notifyRoomReorder(currentRoom, newMessage);

      this.logger.log(`Mensaje enviado exitosamente: ${(newMessage as any)._id}`);

      return newMessage;
    } catch (error) {
      this.logger.error(`Error al enviar mensaje de usuario ${userId}:`, error);
      throw new HttpException('Error al enviar el mensaje', HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Extrae el ID del usuario de los datos JWT
   *
   * @private
   * @param userData - Datos del usuario JWT
   * @returns string - ID del usuario
   */
  private extractUserId(userData: IUserDataJWT): string {
    return userData?.id || userData?._id || 'unknown';
  }

  /**
   * Crea y guarda un mensaje en la base de datos
   *
   * @private
   * @param messageData - Datos del mensaje
   * @param userId - ID del usuario
   * @returns Promise<ChatMessage> - Mensaje creado
   */
  private async createAndSaveMessage(
    messageData: ChatMessageData,
    userId: string,
  ): Promise<ChatMessage> {
    const message = new this.chatMessageModel({
      chatRoomId: messageData.roomId,
      content: messageData.text,
      type: messageData.typeMessage,
      userId: userId,
      status: ChatMessageStatus.SENT,
      readBy: [userId],
    });

    return await message.save();
  }

  /**
   * Actualiza la fecha del último mensaje de la sala
   *
   * @private
   * @param roomId - ID de la sala
   * @returns Promise<any> - Sala actualizada
   */
  private async updateRoomLastMessage(roomId: string): Promise<any> {
    return await this.chatRoomModel.findOneAndUpdate(
      { _id: new Types.ObjectId(roomId) },
      { lastMessageAt: new Date() },
      { new: true },
    );
  }

  /**
   * Verifica si la sala es de tipo IA_ASSISTANT
   *
   * @private
   * @param room - Sala de chat
   * @returns boolean - True si es sala de IA
   */
  private isAIRoom(room: any): boolean {
    return room?.chatRoomType === ChatRoomType.IA_ASSISTANT;
  }

  /**
   * Notifica a todos los participantes sobre el reordenamiento de salas
   *
   * @private
   * @param room - Sala de chat
   * @param message - Mensaje enviado
   */
  private async notifyRoomReorder(room: any, message: ChatMessage): Promise<void> {
    for (const userId of room?.participants || []) {
      const totalUnreadMessages = await this.getUnreadMessageCount(room._id, userId.toString());

      this.socket.to(userId.toString()).emit('reorderListRooms', {
        ...room.toJSON(),
        totalUnreadMessages,
        lastMessage: message,
      });
    }
  }

  /**
   * Obtiene el conteo de mensajes no leídos para un usuario
   *
   * @private
   * @param roomId - ID de la sala
   * @param userId - ID del usuario
   * @returns Promise<number> - Número de mensajes no leídos
   */
  private async getUnreadMessageCount(roomId: string, userId: string): Promise<number> {
    return await this.chatMessageModel.countDocuments({
      chatRoomId: roomId,
      readBy: { $ne: userId },
      'metadata.isDeleted': { $ne: true },
    });
  }

  /**
   * Emite un mensaje a todos los participantes de la sala excepto al remitente
   *
   * @private
   * @param message - Mensaje a emitir
   * @param room - Sala de chat
   * @param excludeUserId - ID del usuario a excluir (opcional)
   */
  private emitMessageToRoom(message: ChatMessage, room: any, excludeUserId?: string): void {
    if (!this.socket) {
      this.logger.warn('Socket no está disponible para emitir mensaje');

      return;
    }

    const roomId = room._id.toString();

    for (const userId of room?.participants || []) {
      if (excludeUserId && userId.toString() === excludeUserId) {
        continue; // Saltar al remitente
      }

      this.socket.to(roomId).emit('newMessage', message);
      this.logger.debug(`Mensaje emitido a usuario ${userId} en sala ${roomId}`);
    }
  }

  /**
   * Emite un evento de escritura a todos los participantes de la sala excepto al remitente
   *
   * @private
   * @param eventType - Tipo de evento (aiTypingStart, aiTypingStop)
   * @param roomId - ID de la sala
   * @param room - Sala de chat
   * @param excludeUserId - ID del usuario a excluir (opcional)
   */
  private emitTypingEvent(
    eventType: 'aiTypingStart' | 'aiTypingStop',
    roomId: string,
    room: any,
    excludeUserId?: string,
  ): void {
    if (!this.socket) {
      this.logger.warn('Socket no está disponible para emitir evento de escritura');

      return;
    }

    const eventData: TypingEventData = {
      roomId,
      userId: excludeUserId || this.AI_ASSISTANT_ID,
    };

    for (const userId of room?.participants || []) {
      if (excludeUserId && userId.toString() === excludeUserId) {
        continue; // Saltar al remitente
      }

      this.socket.to(roomId).emit(eventType, eventData);
      this.logger.debug(`Evento ${eventType} emitido a usuario ${userId} en sala ${roomId}`);
    }
  }

  /**
   * Genera una respuesta automática de IA para salas de tipo IA_ASSISTANT
   *
   * @description Obtiene el historial de conversación, genera una respuesta
   * usando el servicio de IA, crea un mensaje de IA y lo envía a los participantes.
   * Incluye eventos de escritura (typing) para mejorar la experiencia del usuario.
   *
   * @private
   * @param messageData - Datos del mensaje que activó la respuesta de IA
   * @param userData - Información del usuario
   * @param room - Sala de chat actual
   *
   * @example
   * ```typescript
   * await this.generateAIResponse(messageData, userData, currentRoom);
   * ```
   */
  private async generateAIResponse(
    messageData: ChatMessageData,
    userData: IUserDataJWT,
    room: any,
  ): Promise<void> {
    try {
      this.logger.log(`Generando respuesta de IA para sala ${messageData.roomId}`);

      // Emitir evento de inicio de escritura de IA
      this.emitTypingEvent('aiTypingStart', messageData.roomId, room, this.AI_ASSISTANT_ID);

      // Obtener historial de conversación
      const conversationHistory = await this.getConversationHistory(messageData.roomId);

      // Generar respuesta de IA
      const aiResponse = await this.generateAIResponseContent(
        messageData.text,
        conversationHistory,
        userData,
      );

      // Emitir evento de fin de escritura de IA
      this.emitTypingEvent('aiTypingStop', messageData.roomId, room, this.AI_ASSISTANT_ID);

      // Crear y guardar mensaje de IA
      const aiMessage = await this.createAIMessage(messageData.roomId, aiResponse);

      // Actualizar sala y notificar participantes
      await this.updateRoomAndNotifyParticipants(room, aiMessage);

      this.logger.log(`Respuesta de IA generada exitosamente para sala ${messageData.roomId}`);
    } catch (error) {
      // Asegurar que se emita el evento de fin de escritura en caso de error
      this.emitTypingEvent('aiTypingStop', messageData.roomId, room, this.AI_ASSISTANT_ID);

      this.logger.error(`Error generando respuesta de IA para sala ${messageData.roomId}:`, error);
      // No lanzar error para no interrumpir el flujo principal del mensaje
    }
  }

  /**
   * Obtiene el historial de conversación para la IA
   *
   * @private
   * @param roomId - ID de la sala
   * @returns Promise<ConversationHistoryItem[]> - Historial de conversación
   */
  private async getConversationHistory(roomId: string): Promise<ConversationHistoryItem[]> {
    const messages = await this.chatMessageModel
      .find({
        chatRoomId: roomId,
        'metadata.isDeleted': { $ne: true },
      })
      .sort({ createdAt: -1 })
      .limit(this.AI_CONVERSATION_LIMIT)
      .lean();

    return messages.reverse().map((msg) => ({
      role: (msg.userId?.toString() === this.AI_ASSISTANT_ID ? 'assistant' : 'user') as
        | 'assistant'
        | 'user',
      content: msg.content || '',
      timestamp: (msg as any).createdAt || new Date(),
    }));
  }

  /**
   * Genera el contenido de la respuesta de IA con detección automática de RAG
   *
   * @private
   * @param userMessage - Mensaje del usuario
   * @param history - Historial de conversación
   * @param userData - Datos del usuario
   * @returns Promise<any> - Respuesta de IA
   */
  private async generateAIResponseContent(
    userMessage: string,
    history: ConversationHistoryItem[],
    userData: IUserDataJWT,
  ): Promise<any> {
    // Determinar si usar RAG o respuesta normal
    const shouldUseRAG = this.shouldUseRAG(userMessage);

    const extendedUserData = userData as any;
    const parents = extendedUserData.companySelected?.parents || [];

    const modules = await this.parentModel.find({ _id: { $in: parents } }, { name: 1 }).lean();

    const modulesNames = modules.map((module) => module.name);

    const translatedModulesNames = this.translateModules(modulesNames);

    if (shouldUseRAG) {
      try {
        this.logger.log('Generando respuesta con RAG');

        // Usar RAG para generar respuesta
        const ragResponse = await this.chatAIRAGService.generateChatResponse(userMessage, history, {
          userId: userData.id || userData._id || 'unknown',
          userName: 'Usuario',
          companyId: (userData as any).companyId,
          modules: translatedModulesNames,
        });

        console.log('ragResponse', ragResponse);

        this.logger.log(
          `RAG generó respuesta con ${ragResponse.metadata.retrievedChunks.length} chunks`,
        );

        return {
          content: ragResponse.content,
          context: ragResponse.context,
          metadata: {
            ...ragResponse.metadata,
            isRAGResponse: true,
          },
        };
      } catch (ragError) {
        this.logger.error('Error con RAG, usando respuesta normal:', ragError);

        // Fallback a respuesta normal
        return await this.generateNormalAIResponse(userMessage, history, userData);
      }
    } else {
      this.logger.log('Generando respuesta normal (sin RAG)');

      // Usar respuesta normal
      return await this.generateNormalAIResponse(userMessage, history, userData);
    }
  }

  /**
   * Genera respuesta normal sin RAG (fallback)
   *
   * @private
   * @param userMessage - Mensaje del usuario
   * @param history - Historial de conversación
   * @param userData - Datos del usuario
   * @returns Promise<any> - Respuesta normal
   */
  private async generateNormalAIResponse(
    userMessage: string,
    history: ConversationHistoryItem[],
    userData: IUserDataJWT,
  ): Promise<any> {
    console.log('USER DATA', userData);

    const normalResponse = await this.chatAIService.generateChatResponse(userMessage, history, {
      userId: userData.id || userData._id || 'unknown',
      userName: 'Usuario',
      companyId: (userData as any).companyId,
    });

    return {
      content: normalResponse.content,
      context: normalResponse.context,
      metadata: {
        ...normalResponse.metadata,
        isRAGResponse: false,
        retrievedChunks: [],
        retrievalTime: 0,
        suggestions: [],
      },
    };
  }

  /**
   * Determina si la consulta requiere RAG
   *
   * @private
   * @param userMessage - Mensaje del usuario
   * @returns boolean - True si requiere RAG
   */
  private shouldUseRAG(userMessage: string): boolean {
    const knowledgeKeywords = [
      'cómo',
      'como',
      'qué',
      'que',
      'cuál',
      'cual',
      'dónde',
      'donde',
      'cuándo',
      'cuando',
      'por qué',
      'porque',
      'porque',
      'funciona',
      'usar',
      'utilizar',
      'configurar',
      'instalar',
      'proceso',
      'procedimiento',
      'pasos',
      'guía',
      'manual',
      'documentación',
      'ayuda',
      'soporte',
      'tutorial',
      'solicitud',
      'cotización',
      'proveedor',
      'orden',
      'compra',
      'inventario',
      'gestión',
      'aprobar',
      'rechazar',
    ];

    const message = userMessage.toLowerCase();

    // Detección por palabras clave
    const hasKeywords = knowledgeKeywords.some((keyword) => message.includes(keyword));

    // Detección por patrones de pregunta
    const questionPatterns = [
      /^¿.*\?$/, // Preguntas que empiezan con ¿
      /^como\s/, // "como hacer..."
      /^que\s/, // "que es..."
    ];

    const hasQuestionPattern = questionPatterns.some((pattern) => pattern.test(message));

    // Detección por longitud (consultas muy cortas probablemente no necesiten RAG)
    const isLongEnough = message.length >= 10;

    return (hasKeywords || hasQuestionPattern) && isLongEnough;
  }

  /**
   * Crea y guarda un mensaje de IA (actualizado para incluir metadata RAG)
   *
   * @private
   * @param roomId - ID de la sala
   * @param aiResponse - Respuesta generada por la IA
   * @returns Promise<ChatMessage> - Mensaje de IA creado
   */
  private async createAIMessage(roomId: string, aiResponse: any): Promise<ChatMessage> {
    // Extraer solo el contenido para el frontend, manteniendo la estructura original
    const messageContent =
      typeof aiResponse.content === 'string'
        ? aiResponse.content
        : aiResponse.content?.content || JSON.stringify(aiResponse);

    const aiMessage = new this.chatMessageModel({
      chatRoomId: roomId,
      content: messageContent,
      type: ChatMessageType.AI_RESPONSE,
      userId: this.AI_ASSISTANT_ID,
      status: ChatMessageStatus.SENT,
      readBy: [this.AI_ASSISTANT_ID],
      metadata: {
        aiModel: aiResponse.context?.model || aiResponse.model,
        aiTokens: aiResponse.context?.tokens || aiResponse.tokens || 0,
        aiCost: aiResponse.context?.cost || aiResponse.cost || 0,
        isRAGResponse: aiResponse.metadata?.isRAGResponse || false,
        retrievedChunks: aiResponse.metadata?.retrievedChunks || [],
        retrievalTime: aiResponse.metadata?.retrievalTime || 0,
        suggestions: aiResponse.metadata?.suggestions || [],
      },
    });

    return await aiMessage.save();
  }

  /**
   * Actualiza la sala y notifica a los participantes sobre el mensaje de IA
   *
   * @private
   * @param room - Sala de chat
   * @param aiMessage - Mensaje de IA
   */
  private async updateRoomAndNotifyParticipants(room: any, aiMessage: ChatMessage): Promise<void> {
    // Actualizar fecha del último mensaje
    await this.chatRoomModel.findOneAndUpdate(
      { _id: new Types.ObjectId(room._id) },
      { lastMessageAt: new Date() },
    );

    // Enviar mensaje de IA vía WebSocket (excluyendo a la IA)
    this.emitMessageToRoom(aiMessage, room, this.AI_ASSISTANT_ID);

    // Notificar reordenamiento de salas
    await this.notifyRoomReorder(room, aiMessage);
  }

  /**
   * Obtiene todas las salas de chat de un usuario con paginación
   *
   * @description Busca todas las salas donde el usuario es participante,
   * las ordena por fecha del último mensaje y aplica paginación.
   *
   * @param paginationDto - Parámetros de paginación (skip, limit)
   * @param userId - ID del usuario
   *
   * @returns Promise<ChatRoom[]> - Lista de salas del usuario
   *
   * @throws {HttpException} Si ocurre un error al obtener las salas
   *
   * @example
   * ```typescript
   * const rooms = await this.chatsService.findAllRoomsByUserId(
   *   { skip: 0, limit: 20 },
   *   'user-123'
   * );
   * ```
   */
  async findAllRoomsByUserId(paginationDto: PaginationDto, userId: string): Promise<ChatRoom[]> {
    try {
      this.logger.log(`Obteniendo salas para usuario ${userId} con paginación:`, paginationDto);

      const rooms = await this.chatRoomModel
        .find({
          participants: { $in: [new Types.ObjectId(userId)] },
          active: true,
        })
        .populate({
          path: 'participants',
          select: '_id name email', // Solo campos necesarios
        })
        .skip(paginationDto.skip)
        .limit(paginationDto.limit)
        .sort({ lastMessageAt: -1 })
        .lean();

      this.logger.log(`Se encontraron ${rooms.length} salas para usuario ${userId}`);

      return rooms;
    } catch (error) {
      this.logger.error(`Error obteniendo salas para usuario ${userId}:`, error);
      throw new HttpException('Error al obtener las salas del usuario', HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Obtiene todos los mensajes de una sala con paginación
   *
   * @description Busca todos los mensajes de una sala específica,
   * los ordena por fecha de creación y aplica paginación.
   *
   * @param roomId - ID de la sala
   * @param paginationDto - Parámetros de paginación (skip, limit)
   *
   * @returns Promise<ChatMessage[]> - Lista de mensajes de la sala
   *
   * @throws {HttpException} Si ocurre un error al obtener los mensajes
   *
   * @example
   * ```typescript
   * const messages = await this.chatsService.findAllMessagesByRoomId(
   *   'room-123',
   *   { skip: 0, limit: 50 }
   * );
   * ```
   */
  async findAllMessagesByRoomId(
    roomId: string,
    paginationDto: PaginationDto,
  ): Promise<ChatMessage[]> {
    try {
      this.logger.log(`Obteniendo mensajes para sala ${roomId} con paginación:`, paginationDto);

      if (!roomId) {
        throw new HttpException('Room ID is required', HttpStatus.BAD_REQUEST);
      }

      const messages = await this.chatMessageModel
        .find({
          chatRoomId: roomId,
          'metadata.isDeleted': { $ne: true },
        })
        .populate({
          path: 'userId',
          select: '_id name email', // Solo campos necesarios
        })
        .skip(paginationDto.skip)
        .limit(paginationDto.limit)
        .sort({ createdAt: -1 })
        .lean();

      this.logger.log(`Se encontraron ${messages.length} mensajes para sala ${roomId}`);

      return messages;
    } catch (error) {
      this.logger.error(`Error obteniendo mensajes para sala ${roomId}:`, error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
