import {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from '@shared/enum/notification.enum';
import { PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { Types } from 'mongoose';
import { Injectable } from '@nestjs/common';

import { NotificationsService } from '../../notifications/notifications.service';

@Injectable()
export class CorrectionPurchaseRequestNotification {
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
        message: 'PURCHASE_REQUEST_RETURNED_TO_CORRECTION',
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
