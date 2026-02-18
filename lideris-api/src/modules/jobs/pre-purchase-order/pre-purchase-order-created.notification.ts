import { PrePurchaseOrderDocument } from '@shared/schemas/pre-purchase-order.schema';
import { User } from '@shared/schemas/user.schema';
import { NotificationPriority } from '@shared/enum/notification.enum';
import { NotificationType } from '@shared/enum/notification.enum';
import { NotificationCategory } from '@shared/enum/notification.enum';
import { NotificationsService } from 'src/modules/notifications/notifications.service';
import { Types } from 'mongoose';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PrePurchaseOrderCreatedNotification {
  constructor(private readonly notificationService: NotificationsService) {}

  async execute(
    prePurchaseOrder: PrePurchaseOrderDocument,
    usersToNotify: Types.ObjectId[],
    userResponsible: User,
  ) {
    for (const user of usersToNotify) {
      await this.notificationService.create({
        userId: user.toString(),
        title:
          'The preorder purchase #' +
          (prePurchaseOrder.serial ? prePurchaseOrder.serial : '') +
          ' has been created.',
        message: 'PRE_PURCHASE_ORDER_CREATED',
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.NEW,
        payload: JSON.stringify({
          prePurchaseOrderSerial: prePurchaseOrder.serial,
          prePurchaseOrderId: prePurchaseOrder._id.toString(),
          userResponsible: userResponsible.fullName,
        }),
        category: NotificationCategory.PRE_PURCHASE_ORDER,
      });
    }
  }
}
