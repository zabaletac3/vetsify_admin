import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import constants from 'src/constants';
import { JwtService } from '@nestjs/jwt';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/quotations',
  transports: ['websocket', 'polling'],
  cookie: true,
})
export class QuotationGateway {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(QuotationGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  // Map to track which sockets are listening to which processes
  private processSubscriptions: Map<string, Set<string>> = new Map();

  async handleConnection(client: AuthenticatedSocket) {
    try {
      this.logger.log(`Trying to connect with socket: ${client.id}`);

      const payload = await this.validateAccessToken(client);

      if (!payload) {
        this.logger.warn(`Token without payload: ${client.id}`);
        client.emit('connection:error', {
          message: 'UNAUTHORIZED',
          description: 'INVALID TOKEN',
        });
        client.disconnect(true);

        return;
      }

      const userId = payload.sub || payload.id;

      if (!userId) {
        this.logger.warn(`Token without userId: ${client.id}`);
        client.emit('connection:error', {
          message: 'UNAUTHORIZED',
          description: 'INVALID USER ID',
        });
        client.disconnect(true);

        return;
      }

      client.userId = userId;
      this.logger.log(`User ${userId} connected with socket ${client.id}`);

      client.emit('connection:success', {
        message: 'Connected to the notifications system',
        userId,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.error(`Error in connection: ${error.message}`);
      client.emit('connection:error', {
        message: 'CONNECTION_FAILED',
        description: error.message,
      });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    this.processSubscriptions.forEach((sockets, processId) => {
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.processSubscriptions.delete(processId);
      }
    });
  }

  /**
   * The client subscribes to a specific process
   */
  @SubscribeMessage('subscribe-process')
  handleSubscribeProcess(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { processId: string },
  ) {
    const { processId } = data;

    if (!this.processSubscriptions.has(processId)) {
      this.processSubscriptions.set(processId, new Set());
    }

    this.processSubscriptions.get(processId).add(client.id);

    // Join the client to a specific room for that process
    client.join(`process:${processId}`);

    this.logger.log(`Client ${client.id} subscribed to process ${processId}`);

    return { success: true, message: `Subscribed to process ${processId}` };
  }

  @SubscribeMessage('unsubscribe-process')
  handleUnsubscribeProcess(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { processId: string },
  ) {
    const { processId } = data;

    if (this.processSubscriptions.has(processId)) {
      this.processSubscriptions.get(processId).delete(client.id);

      if (this.processSubscriptions.get(processId).size === 0) {
        this.processSubscriptions.delete(processId);
      }
    }

    client.leave(`process:${processId}`);

    this.logger.log(`Client ${client.id} unsubscribed from quotation ${processId}`);

    return { success: true, message: `Unsubscribed from quotation ${processId}` };
  }

  /**
   * Emit that the processing has started
   */
  emitProcessingStarted(processId: string) {
    this.server.to(`process:${processId}`).emit('processing-started', {
      processId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit a chunk of the streaming response from the AI
   */
  emitStreamChunk(processId: string, chunk: string) {
    this.server.to(`process:${processId}`).emit('stream-chunk', {
      processId,
      chunk,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit progress update
   */
  emitProgressUpdate(processId: string, progress: number) {
    this.server.to(`process:${processId}`).emit('progress-update', {
      processId,
      progress,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit that the processing has completed
   */
  emitProcessingCompleted(processId: string, result: any) {
    this.server.to(`process:${processId}`).emit('processing-completed', {
      processId,
      result,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit that the processing has completed
   */
  emitComparisonCompleted(processId: string, result: any) {
    this.server.to(`process:${processId}`).emit('comparison-completed', {
      processId,
      result,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit an error in the processing
   */
  emitProcessingError(processId: string, error: string) {
    this.server.to(`process:${processId}`).emit('processing-error', {
      processId,
      error,
      timestamp: new Date().toISOString(),
    });
  }

  private async validateAccessToken(client: Socket): Promise<IUserDataJWT> {
    try {
      const token = client.handshake.auth?.token || client.handshake.query?.token;

      if (!token) {
        this.logger.warn(`Client without token tried to connect: ${client.id}`);
        throw new WsException({
          message: 'UNAUTHORIZED',
          description: 'DO NOT HAVE TOKEN IN CONNECTION',
        });
      }

      // Log para debugging (remover en producción después de arreglar)
      this.logger.debug(`Validating token for client: ${client.id}`);
      this.logger.debug(`Token preview: ${token.substring(0, 20)}...`);

      return await this.jwtService.verifyAsync(token, {
        secret: constants.JWT_SECRET,
      });
    } catch (error) {
      this.logger.error(`Token validation failed: ${error.message}`);

      if (error.name === 'JsonWebTokenError') {
        throw new WsException({
          message: 'UNAUTHORIZED',
          description: 'Invalid token signature',
        });
      }

      if (error.name === 'TokenExpiredError') {
        throw new WsException({
          message: 'UNAUTHORIZED',
          description: 'Token has expired',
        });
      }

      throw new WsException(error);
    }
  }
}
