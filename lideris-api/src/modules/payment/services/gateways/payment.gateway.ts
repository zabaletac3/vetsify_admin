import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import constants from 'src/constants';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/payments',
  transports: ['websocket', 'polling'],
})
export class PaymentGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(PaymentGateway.name);

  // Mapa para rastrear clientes suscritos a procesos: ProcessId -> Set<SocketId>
  private processSubscriptions: Map<string, Set<string>> = new Map();

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.query?.token;

      if (!token) {
        this.logger.warn(`Client without token: ${client.id}`);
        client.disconnect();

        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: constants.JWT_SECRET,
      });

      client.userId = payload.sub || payload.id;
      this.logger.log(`User ${client.userId} connected to Payments Gateway`);

      client.emit('connection:success', {
        message: `Connected to Payments Gateway ${client.userId}`,
      });
    } catch (error) {
      this.logger.error(`Connection failed: ${error.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    // Limpiar suscripciones
    this.processSubscriptions.forEach((sockets, processId) => {
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.processSubscriptions.delete(processId);
      }
    });
  }

  @SubscribeMessage('subscribe-process')
  handleSubscribeProcess(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { processId: string },
  ) {
    const { processId } = data;

    if (!processId) return;

    client.join(`process:${processId}`);

    client.emit('subscribed:payment', { processId });

    this.logger.log(`Client ${client.id} subscribed to process ${processId}`);

    return { success: true, message: `Subscribed to process ${processId}` };
  }

  emitProcessingStarted(processId: string) {
    this.server.to(`process:${processId}`).emit('processing-started', {
      processId,
      timestamp: new Date().toISOString(),
    });
  }

  emitProcessingCompleted(processId: string, result: any, jobId?: string) {
    this.server.to(`process:${processId}`).emit('processing-completed', {
      processId,
      jobId,
      result,
      timestamp: new Date().toISOString(),
    });
  }

  emitProcessingError(processId: string, error: string) {
    this.server.to(`process:${processId}`).emit('processing-error', {
      processId,
      error,
      timestamp: new Date().toISOString(),
    });
  }
}
