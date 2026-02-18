import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module';

import { NotificationsGateway } from './notifications-gateway.gateway';

@Module({
  imports: [NotificationsModule],
  providers: [NotificationsGateway],
})
export class NotificationsGatewayModule {}
