import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { PurchaseNotificationDto } from '@shared/dtos/events/notifications/purchase-notificacion.dto';
import { User } from '@shared/schemas/user.schema';

import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class NotificationsEvents {
  private logger = new Logger(NotificationsEvents.name);

  constructor(
    private readonly notificationService: NotificationsService,
    @InjectModel(User.name) private readonly usersService: UsersService,
  ) {}

  @OnEvent('purchase-notification')
  async createNotification(purchaseNotifications: PurchaseNotificationDto) {
    try {
      const { users, baseNotification } = purchaseNotifications;

      Promise.all(
        users.map(async (user) => {
          //this.logger.log(`Sending notification to user ${user}`);
          const noty = await this.notificationService.create({
            ...baseNotification,
            userId: user.toString(),
          });

          console.log({ noty });
        }),
      );
    } catch (e) {
      this.logger.error(e);
    }
  }
}
