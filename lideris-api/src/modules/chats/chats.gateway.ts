import { Server, Socket } from 'socket.io';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import { JwtService } from '@nestjs/jwt';
import constants from 'src/constants';
import { SuscribeRoomPayloadDto } from '@shared/dtos/chat/suscribe-room-payload.dto';

import { ChatsService } from './chats.service';

@WebSocketGateway({
  cors: {
    credentials: true,
  },
  namespace: '/chat',
  transports: ['websocket', 'polling'],
  cookie: true,
})
export class ChatsGateway {
  @WebSocketServer()
  server: Server;

  private logger = new Logger(ChatsGateway.name);
  constructor(
    private readonly chatsService: ChatsService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * MESSAGE FOR SUBSCRIBE USER TO ROOM SOCKET IO
   */
  @SubscribeMessage('subscribeAiChat')
  async createUserRoom(
    @MessageBody()
    payload: SuscribeRoomPayloadDto,
    @ConnectedSocket()
    client: Socket,
  ): Promise<any> {
    try {
      // SAVE NEW CHAT
      const chatData: any = await this.chatsService.saveChatByPlanId(
        payload,
        client.handshake.auth.userId,
      );
      // Extraer el id del cliente conectado
      const clientId = client.handshake.auth.userId;

      this.logger.log(`Cliente conectado con id: ${clientId}`);

      // JOIN TO chat service ROOM
      client.join(`${chatData._id}`);
      console.log('59 ==> CHAT DATA =>', chatData);

      return chatData;
    } catch (error) {
      this.logger.error(error);
      throw new WsException(error);
    }
  }

  handleConnection(client: Socket) {
    try {
      // VALIDATE CONNECTION WITH AUTH
      this.validateAccessToken(client)
        .then((userData) => {
          this.logger.log(
            `IP: ${client.handshake.address} - method: connection - url: ${client?.handshake?.headers?.host} - user: ${userData?.id} - client: ${client.id}`,
          );
          client.handshake.auth.userId = userData?.id;
        })
        .catch((error) => {
          // DISCONNECT IF NOT VALIDATE JWT
          client.disconnect(true);
          this.logger.error(error);
        });
      console.log('41 ==> USER JOINED =>', client.handshake.auth);
    } catch (error) {
      // DISCONNECT IF NOT VALIDATE JWT
      client.disconnect(true);
      this.logger.error(error);
    }
  }

  afterInit(server: Server) {
    // SET SOCKET SERVER INSTANCE FOR USER IN CONTROLLER chat.controller
    this.chatsService.socket = server;
  }

  handleDisconnect(client: Socket) {
    console.log('62 ==> USER DISCONNECTED =>', client.handshake.auth);
  }

  private async validateAccessToken(client: Socket): Promise<IUserDataJWT> {
    // GET AUTHORIZATION HEADER
    const authorizationToken = client?.handshake?.auth?.authorization;

    // VALIDATE TOKEN
    if (!authorizationToken) {
      throw new WsException({
        message: 'UNAUTHORIZED',
        description: 'INVALID TOKEN',
      });
    }

    // DECODE TOKEN
    return await this.jwtService.verifyAsync(authorizationToken, {
      secret: constants.JWT_SECRET,
    });
  }
}
