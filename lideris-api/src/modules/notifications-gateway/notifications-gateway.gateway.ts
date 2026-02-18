import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Socket, Server } from 'socket.io';
import { Logger } from '@nestjs/common';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';

import { NotificationsService } from '../notifications/notifications.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
    // origin: constants.ALLOW_API_DOMAINS_ORIGIN.split(','),
    credentials: true,
  },
  namespace: '/notifications',
  // path: '/notifications/ws',
  transports: ['websocket', 'polling'],
  cookie: true,
})
export class NotificationsGateway {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  // Map to track active connections by user
  userConnections = new Map<string, Set<string>>();

  constructor(private readonly notificationsService: NotificationsService) {}

  @SubscribeMessage('subscribe:notifications')
  async handleSubscribeToNotifications(@ConnectedSocket() client: AuthenticatedSocket) {
    const userId = client.userId;

    if (!userId) {
      client.emit('error', { message: 'User not authenticated' });

      return;
    }

    // Join the client to a specific room of its userId
    await client.join(`${userId}`);

    this.logger.log(`User ${userId} subscribed to notifications`);

    // Confirm subscription
    client.emit('notifications:subscribed', {
      message: 'Subscribed to notifications in real time',
      userId,
    });

    const totalUnreadNotifications =
      await this.notificationsService.countUnreadNotifications(userId);

    return { totalUnreadNotifications };
  }

  @SubscribeMessage('subscribe:order')
  async handleSubscribeOrder(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const { orderId } = data;

    if (!orderId) {
      client.emit('error', { message: 'orderId missing' });

      return;
    }

    await client.join(`order:${orderId}`);

    this.logger.log(`Socket ${client.id} joined order room order:${orderId}`);

    client.emit('order:subscribed', {
      message: `Subscribed to real‑time updates for order ${orderId}`,
      orderId,
    });
  }

  /**
   * DISCONNECT USER NOTIFICATIONS
   */
  @SubscribeMessage('disconnect:notifications')
  disconnectChat(
    @MessageBody()
    @ConnectedSocket()
    client: Socket,
  ) {
    client.disconnect();
  }

  /**
   * AFTER INIT FOR NOTIFICATIONS
   * @param nameSpace - The name space
   * @returns void
   */
  afterInit(server: Server) {
    this.notificationsService.socket = server;
  }

  /**
   * HANDLE CONNECTION FOR NOTIFICATIONS
   * @param client - The client socket
   * @returns void
   */
  async handleConnection(client: AuthenticatedSocket) {
    try {
      try {
        // Extract the token from the handshake (query params or headers)
        const token =
          client.handshake.auth?.token ||
          client.handshake.query?.token ||
          client.handshake.headers?.auth;

        if (!token) {
          this.logger.warn(`Client without token tried to connect: ${client.id}`);
          client.disconnect();

          return;
        }

        // Verify and decode the JWT
        const payload = decodeJWTToken(token);

        const userId = payload.sub || payload.id;

        if (!userId) {
          this.logger.warn(`Token without userId: ${client.id}`);
          client.disconnect();

          return;
        }

        // Associate the userId to the socket
        client.userId = userId;

        // Add the connection to the users connected map
        if (!this.userConnections.has(userId)) {
          this.userConnections.set(userId, new Set());
        }

        this.userConnections.get(userId).add(client.id);

        this.logger.log(`User ${userId} connected with socket ${client.id}`);

        // Notify the user about its connection status
        client.emit('connection:success', {
          message: 'Connected to the notifications system',
          userId,
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        this.logger.error(`Error in connection: ${error.message}`);
        client.disconnect();
      }
    } catch (error) {
      this.logger.error('Connection error:', error);
      client.disconnect();
    }
  }

  /**
   * HANDLE DISCONNECT FOR NOTIFICATIONS
   * @param client - The client socket
   * @returns void
   */
  handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.userId;

    if (userId) {
      // Remover la conexión del mapa
      const connections = this.userConnections.get(userId);

      if (connections) {
        connections.delete(client.id);

        // Si no hay más conexiones para este usuario, remover del mapa
        if (connections.size === 0) {
          this.userConnections.delete(userId);
          this.logger.log(`User ${userId} completely disconnected`);
        }
      }
    }

    this.logger.log(`User disconnected: ${client.id}`);
  }
}
