import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { Model } from 'mongoose';
import {
  NotificationPriority,
  NotificationType,
  NotificationCategory,
} from '@shared/enum/notification.enum';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { Company } from '@shared/schemas/company.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { User } from '@shared/schemas/user.schema';
import { IQuotationPopulate } from '@shared/interfaces/interface-schemas/quoation-populate.interface';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { ParentName, ParentScope } from '@shared/enum/position.enum';

import { UsersService } from '../users/users.service';

import { NotificationsEvents } from './notifications.events';

@Injectable()
export class QuotationsEvents {
  private readonly logger = new Logger(QuotationsEvents.name);

  private readonly notificationKeys = {
    QUOTATION_ADDED_TO_PREORDER: 'QUOTATION_ADDED_TO_PREORDER',
    QUOTATION_UPDATED_PREORDER: 'QUOTATION_UPDATED_PREORDER',
    QUOTATION_DELETED_PREORDER: 'QUOTATION_DELETED_PREORDER',
    QUOTATION_REJECTED_PREORDER: 'QUOTATION_REJECTED_PREORDER',
    QUOTATION_APPROVED_PREORDER: 'QUOTATION_APPROVED_PREORDER',
  };

  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<QuotationDocument>,
    private readonly notificationsEvents: NotificationsEvents,
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    private readonly usersService: UsersService,
  ) {}

  @OnEvent('new-preorder-quoation-created')
  async createQuotationPreOrder(quoationId: string) {
    console.log({ EVENT: 'new-preorder-quoation-created' });
    const quotation = await this.quotationModel
      .findById(quoationId)
      .select('companyId prePurchaseOrderId status createdBy serial')
      .populate([
        {
          path: 'companyId',
          model: Company.name,
          select: 'name',
        },
        {
          path: 'prePurchaseOrderId',
          model: PrePurchaseOrder.name,
          select: 'serial departmentId areaId',
        },
        {
          path: 'createdBy',
          model: User.name,
          select: 'fullName email username',
        },
      ])
      .lean<IQuotationPopulate>();

    if (!quotation) {
      throw new HttpException('Quotation ' + quoationId + ' not found', HttpStatus.NOT_FOUND);
    }

    const usersFilters: PositionScopeFilterDto = {
      companyId: quotation.companyId._id.toString(),
      departmentId: quotation.prePurchaseOrderId.departmentId.toString(),
      // areaId: quotation.prePurchaseOrderId.areaId.toString(),
      positionScopeFilter: [
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.ALL },
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.COMPANY },
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.DEPARTMENT },
      ],
    };

    const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

    await this.notificationsEvents.createNotification({
      users: usersToNotify,
      baseNotification: {
        title: `New quote for pre-order #${quotation.prePurchaseOrderId.serial}.`,
        message: this.notificationKeys.QUOTATION_ADDED_TO_PREORDER,
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.NEW,
        payload: JSON.stringify({
          createdBy: quotation.createdBy.fullName,
          quotationSerial: quotation.serial,
          quotationId: quotation._id.toString(),
          prePurchaseOrderSerial: quotation.prePurchaseOrderId.serial,
          prePurchaseOrderId: quotation.prePurchaseOrderId._id.toString(),
        }),
        category: NotificationCategory.QUOTATION,
      },
    });
  }

  @OnEvent('preorder-quoation-updated')
  async updateQuotationPreOrder(quoationId: string, userId: string) {
    console.log({ EVENT: 'preorder-quoation-updated' });
    const quotation = await this.quotationModel
      .findById(quoationId)
      .select('companyId prePurchaseOrderId status createdBy serial')
      .populate([
        {
          path: 'companyId',
          model: Company.name,
          select: 'name',
        },
        {
          path: 'prePurchaseOrderId',
          model: PrePurchaseOrder.name,
          select: 'serial departmentId areaId',
        },
        {
          path: 'createdBy',
          model: User.name,
          select: 'fullName email username',
        },
      ])
      .lean<IQuotationPopulate>();

    if (!quotation) {
      throw new HttpException('Quotation ' + quoationId + ' not found', HttpStatus.NOT_FOUND);

      return;
    }

    const userUpdated = await this.usersService.findUserById(userId);

    const usersFilters: PositionScopeFilterDto = {
      companyId: quotation.companyId._id.toString(),
      departmentId: quotation.prePurchaseOrderId.departmentId.toString(),
      // areaId: quotation.prePurchaseOrderId.areaId.toString(),
      positionScopeFilter: [
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.ALL },
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.COMPANY },
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.DEPARTMENT },
      ],
    };

    const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

    await this.notificationsEvents.createNotification({
      users: usersToNotify,
      baseNotification: {
        title: `Pre-order quote #${quotation.serial} updated.`,
        message: this.notificationKeys.QUOTATION_UPDATED_PREORDER,
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.UPDATE,
        payload: JSON.stringify({
          quotationSerial: quotation.serial,
          quotationId: quotation._id.toString(),
          userUpdated: userUpdated.fullName,
          prePurchaseOrderSerial: quotation.prePurchaseOrderId.serial,
          prePurchaseOrderId: quotation.prePurchaseOrderId._id.toString(),
        }),
        category: NotificationCategory.QUOTATION,
      },
    });
  }

  @OnEvent('preorder-quoation-updated-status')
  async updateQuotationPreOrderStatus(quoationId: string, userId: string, status: QuotationStatus) {
    console.log({ EVENT: 'preorder-quoation-updated-status' });
    const quotation = await this.quotationModel
      .findById(quoationId)
      .select('companyId prePurchaseOrderId status createdBy serial')
      .populate([
        {
          path: 'companyId',
          model: Company.name,
          select: 'name',
        },
        {
          path: 'prePurchaseOrderId',
          model: PrePurchaseOrder.name,
          select: 'serial departmentId areaId',
        },
        {
          path: 'createdBy',
          model: User.name,
          select: 'fullName email username',
        },
      ])
      .lean<IQuotationPopulate>();

    if (!quotation) {
      throw new HttpException('Quotation ' + quoationId + ' not found', HttpStatus.NOT_FOUND);

      return;
    }

    const usersFilters: PositionScopeFilterDto = {
      companyId: quotation.companyId._id.toString(),
      departmentId: quotation.prePurchaseOrderId.departmentId.toString(),
      // areaId: quotation.prePurchaseOrderId.areaId.toString(),
      positionScopeFilter: [
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.ALL },
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.COMPANY },
        { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.DEPARTMENT },
      ],
    };

    const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

    const userUpdated = await this.usersService.findUserById(userId);

    const response = await this.getStatusQuotationMessage(status, quotation.serial);

    console.log({ response });

    await this.notificationsEvents.createNotification({
      users: usersToNotify,
      baseNotification: {
        title: response.title,
        message: response.message,
        priority: NotificationPriority.MEDIUM,
        type: response.type,
        payload: JSON.stringify({
          quotationSerial: quotation.serial,
          quotationId: quotation._id.toString(),
          userUpdated: userUpdated.fullName,
          prePurchaseOrderSerial: quotation.prePurchaseOrderId.serial,
          prePurchaseOrderId: quotation.prePurchaseOrderId._id.toString(),
        }),
        category: NotificationCategory.QUOTATION,
      },
    });
  }

  @OnEvent('validate-if-quotation-is-incomplete')
  async validateIfQuotationIsIncomplete(quotationId: string) {
    console.log({ EVENT: 'validate-if-quotation-is-incomplete' });
    type QuotationPopulated = Quotation & {
      prePurchaseOrderId: {
        _id: string;
        purchaseRequestId: string;
        items: Array<{
          _id: string;
          type: 'service' | 'product';
          quantity: number;
          idService?: string;
          idProduct?: string;
        }>;
        hasQuotationIncomplete: boolean;
      };
    };

    const quotation = await this.quotationModel
      .findById(quotationId, {
        items: 1,
        prePurchaseOrderId: 1,
      })
      .populate({
        path: 'prePurchaseOrderId',
        model: PrePurchaseOrder.name,
        select: 'purchaseRequestId items',
      })
      .lean<QuotationPopulated>();

    const requestItemsLength = quotation.prePurchaseOrderId.items.length;
    const itemsQuotationLength = quotation.items.length;

    if (
      !quotation.prePurchaseOrderId.hasQuotationIncomplete &&
      itemsQuotationLength < requestItemsLength
    ) {
      await this.prePurchaseOrderModel.findByIdAndUpdate(
        quotation.prePurchaseOrderId._id,
        {
          hasQuotationIncomplete: true,
        },
        {
          new: true,
        },
      );
    }

    if (
      quotation.prePurchaseOrderId.hasQuotationIncomplete &&
      itemsQuotationLength === requestItemsLength
    ) {
      await this.prePurchaseOrderModel.findByIdAndUpdate(
        quotation.prePurchaseOrderId._id,
        {
          hasQuotationIncomplete: false,
        },
        {
          new: true,
        },
      );
    }
  }

  private async getStatusQuotationMessage(
    status: QuotationStatus,
    serialQuotation: string,
  ): Promise<{ title: string; message: string; type: NotificationType }> {
    switch (status) {
      case QuotationStatus.DELETED:
        return {
          title: `Pre-order quote #${serialQuotation} deleted.`,
          message: this.notificationKeys.QUOTATION_DELETED_PREORDER,
          type: NotificationType.CANCELLED,
        };
      case QuotationStatus.REJECTED:
        return {
          title: `Pre-order quote #${serialQuotation} rejected.`,
          message: this.notificationKeys.QUOTATION_REJECTED_PREORDER,
          type: NotificationType.REJECTED,
        };
      case QuotationStatus.APPROVED:
        return {
          title: `Pre-order quote #${serialQuotation} approved.`,
          message: this.notificationKeys.QUOTATION_APPROVED_PREORDER,
          type: NotificationType.ACCEPTED,
        };
    }
  }
}
