import { Types } from 'mongoose';
import {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from '@shared/enum/notification.enum';
import { PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { NotificationsService } from 'src/modules/notifications/notifications.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RejectPurchaseRequestNotification {
  constructor(private readonly notificationService: NotificationsService) {}

  async execute(
    purchaseRequest: PurchaseRequestDocument,
    usersToNotify: Types.ObjectId[],
    userResponsible: string,
  ) {
    for (const user of usersToNotify) {
      await this.notificationService.create({
        userId: user.toString(),
        title: 'Purchase request rejected',
        message: 'PURCHASE_REQUEST_REJECTED',
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.NEW,
        payload: JSON.stringify({
          purchaseRequestSerial: purchaseRequest.serial,
          purchaseRequestId: user.toString(),
          userResponsible,
          date: purchaseRequest.createdAt.toLocaleDateString(),
          rejectedReason: purchaseRequest.rejectionReason,
        }),
        category: NotificationCategory.PURCHASE_REQUEST,
      });
    }
  }
}
