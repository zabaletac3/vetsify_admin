import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import { NotificationsService } from 'src/modules/notifications/notifications.service';
import { InjectModel } from '@nestjs/mongoose';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { Model } from 'mongoose';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { PositionType } from '@shared/enum/position.enum';
import {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from '@shared/enum/notification.enum';
import { QuotationStatus } from '@shared/enum/quotations.enum';

@Injectable()
export class QuotationRequestReviewNotification {
  constructor(
    @InjectModel(Quotation.name) readonly quotationModel: Model<QuotationDocument>,
    @InjectModel(Position.name) readonly positionModel: Model<PositionDocument>,
    @InjectModel(User.name) readonly userModel: Model<UserDocument>,
    readonly notificationService: NotificationsService,
  ) {}

  async executeReviewRequest(job: Job) {
    const { quotationId } = job.data;

    await this.findQuotationAndSendNotification(quotationId, QuotationStatus.REQUEST_REVIEW);
  }

  async executeReviewDone(job: Job) {
    const { quotationId } = job.data;

    await this.findQuotationAndSendNotification(quotationId, QuotationStatus.REQUEST_REVIEW_DONE);
  }

  async findQuotationAndSendNotification(
    quotationId: string,
    action: QuotationStatus.REQUEST_REVIEW | QuotationStatus.REQUEST_REVIEW_DONE,
  ) {
    const quotation = await this.quotationModel
      .findById(quotationId, {
        _id: 1,
        prePurchaseOrderId: 1,
        status: 1,
      })
      .populate({
        path: 'prePurchaseOrderId',
        model: 'PrePurchaseOrder',
        options: {
          lean: true,
          projection: {
            _id: 1,
            status: 1,
            purchaseRequestId: 1,
          },
        },
        populate: {
          path: 'purchaseRequestId',
          model: 'PurchaseRequest',
          options: {
            lean: true,
            projection: {
              _id: 1,
              status: 1,
              area: 1,
              department: 1,
            },
          },
          populate: [
            {
              path: 'area',
              model: 'Area',
              options: {
                lean: true,
              },
            },
            {
              path: 'department',
              model: 'Department',
              options: {
                lean: true,
              },
            },
          ],
        },
      })
      .lean<{
        _id: string;
        prePurchaseOrderId: {
          _id: string;
          status: string;
          purchaseRequestId: {
            _id: string;
            status: string;
            area: {
              _id: string;
              name: string;
            };
            department: string;
          };
        };
      }>();

    const area = quotation.prePurchaseOrderId.purchaseRequestId.area;

    if (action === QuotationStatus.REQUEST_REVIEW) {
      const position = await this.positionModel
        .findOne(
          { areaId: area._id, positionType: PositionType.DIRECTOR },
          { _id: 1, name: 1, positionType: 1 },
        )
        .lean();

      if (!position) {
        return;
      }

      const usersToSendNotification = await this.userModel
        .find({ position: { $in: [position._id] } }, { _id: 1, name: 1 })
        .lean();

      console.log('usersToSendNotification', usersToSendNotification);

      for (const user of usersToSendNotification) {
        await this.notificationService.create({
          userId: String(user._id),
          type: NotificationType.NEW,
          title: 'PURCHASE_REQUEST_REVIEW',
          message: 'PURCHASE_REQUEST_REVIEW',
          payload: JSON.stringify({
            quotationId: quotation._id,
            purchaseRequestId: quotation.prePurchaseOrderId.purchaseRequestId._id,
          }),
          priority: NotificationPriority.HIGH,
          category: NotificationCategory.USER,
          requiredAction: true,
        });
      }
    }

    if (action === QuotationStatus.REQUEST_REVIEW_DONE) {
      console.log('action', action);
      const positions = await this.positionModel
        .find(
          { positionType: PositionType.DIRECTOR },
          { _id: 1, name: 1, positionType: 1, parentScopes: 1 },
        )
        .populate([
          {
            path: 'parentScopes.parentId',
            model: 'Parents',
            options: {
              lean: true,
              projection: {
                _id: 1,
                name: 1,
              },
            },
          },
        ])
        .lean<
          {
            _id: string;
            name: string;
            positionType: string;
            parentScopes?: {
              parentId?: {
                _id: string;
                name: string;
              };
            }[];
          }[]
        >();

      const selectedPositionIds: string[] = [];

      for (const position of positions) {
        const hasMatchingScope = position.parentScopes?.some((scope) =>
          scope.parentId?.name?.includes('purchase-order'),
        );

        if (hasMatchingScope) {
          selectedPositionIds.push(String(position._id));
        }
      }

      if (selectedPositionIds.length === 0) {
        return;
      }

      const usersToSendNotification = await this.userModel
        .find({ position: { $in: selectedPositionIds } }, { _id: 1, name: 1 })
        .lean();

      for (const user of usersToSendNotification) {
        await this.notificationService.create({
          userId: String(user._id),
          type: NotificationType.NEW,
          title: 'PURCHASE_REQUEST_REVIEW_DONE',
          message: 'PURCHASE_REQUEST_REVIEW_DONE',
          payload: JSON.stringify({
            quotationId: quotation._id,
            purchaseRequestId: quotation.prePurchaseOrderId.purchaseRequestId._id,
          }),
          priority: NotificationPriority.HIGH,
          category: NotificationCategory.USER,
          requiredAction: true,
        });
      }
    }
  }
}
