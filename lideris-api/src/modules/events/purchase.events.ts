import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import {
  ItemPurchase,
  PurchaseRequest,
  PurchaseRequestDocument,
} from '@shared/schemas/purchase-request.schema';
import { Model } from 'mongoose';
import {
  NotificationPriority,
  NotificationType,
  NotificationCategory,
} from '@shared/enum/notification.enum';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { ParentName, ParentScope } from '@shared/enum/position.enum';

import { UsersService } from '../users/users.service';

import { NotificationsEvents } from './notifications.events';

@Injectable()
export class PurchaseEvents {
  private logger = new Logger(PurchaseEvents.name);

  private readonly notificationKeys = {
    PRE_PURCHASE_ORDER_CREATED: 'PRE_PURCHASE_ORDER_CREATED',
    PURCHASE_REQUEST_REJECTED: 'PURCHASE_REQUEST_REJECTED',
    PURCHASE_REQUEST_RETURNED_TO_CORRECTION: 'PURCHASE_REQUEST_RETURNED_TO_CORRECTION',
  };

  constructor(
    @InjectModel(PrePurchaseOrder.name)
    private prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequestDocument>,
    private readonly notificationsEvents: NotificationsEvents,
    private readonly usersService: UsersService,
    private eventEmitter: EventEmitter2,
  ) {}

  // @OnEvent('purchase-request-approved')
  // async createPrePurchaseOrder(purchaseRequestId: string) {
  //   console.log({ EVENT: 'purchase-request-approved' });
  //   try {
  //     const purchaseRequest = await this.purchaseRequestModel.findById(purchaseRequestId).populate({
  //       path: 'approvedBy',
  //       select: 'username',
  //     });

  //     if (!purchaseRequest) {
  //       throw new Error('Purchase request not found');

  //       return;
  //     }

  //     if (purchaseRequest.orderCreated) {
  //       throw new Error('Purchase request already has an pre order');

  //       return;
  //     }

  //     console.log('purchaseRequest', purchaseRequest);

  //     // Si el item tiene la cantidad en cero no se debe agregar al itemsToSave
  //     const itemsToSave = purchaseRequest.items
  //       .filter((item: ItemPurchase) => item.quantity > 0)
  //       .map(
  //         (item: ItemPurchase): ItemPurchase => ({
  //           ...item,
  //           quantityApproved: 0,
  //           pendingApproval: item.quantity,
  //           purchaseOrderIds: [],
  //         }),
  //       );

  //     console.log('itemsToSave', itemsToSave);

  //     // TODO: FALTA EMITIR LA NOTIFICACION A QUIEN SERA EL RESPONSABLE
  //     const prePurchaseOrder = await this.prePurchaseOrderModel.create({
  //       purchaseRequestId: purchaseRequest._id,
  //       companyId: purchaseRequest.companyId,
  //       areaId: purchaseRequest.area,
  //       departmentId: purchaseRequest.department,
  //       title: purchaseRequest.title,
  //       description: purchaseRequest.description,
  //       items: itemsToSave,
  //       //TODO: Falta definir quien ser el responsable, quien aprueba o quien solicita
  //       userResponsibleId: purchaseRequest.requestBy?._id.toString(),
  //       priority: purchaseRequest.priority,
  //       approvalsBy: purchaseRequest.approvedBy,
  //       requestBy: purchaseRequest.requestBy,
  //       evidences: purchaseRequest.evidences,
  //     });

  //     console.log('prePurchaseOrder', prePurchaseOrder);

  //     const usersFilters: PositionScopeFilterDto = {
  //       companyId: purchaseRequest.companyId._id.toString(),
  //       departmentId: purchaseRequest.department._id.toString(),
  //       // areaId: purchaseRequest.area._id.toString(),
  //       positionScopeFilter: [
  //         { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.ALL },
  //         { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.COMPANY },
  //         { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.DEPARTMENT },
  //       ],
  //     };
  //     const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

  //     const userResponsible = await this.usersService.findUserById(
  //       purchaseRequest.approvedBy._id.toString(),
  //     );

  //     await this.notificationsEvents.createNotification({
  //       users: usersToNotify,
  //       baseNotification: {
  //         title:
  //           'The preorder purchase #' +
  //           (prePurchaseOrder.serial ? prePurchaseOrder.serial : '') +
  //           ' has been created.',
  //         message: this.notificationKeys.PRE_PURCHASE_ORDER_CREATED,
  //         priority: NotificationPriority.MEDIUM,
  //         type: NotificationType.NEW,
  //         payload: JSON.stringify({
  //           prePurchaseOrderSerial: prePurchaseOrder.serial,
  //           prePurchaseOrderId: prePurchaseOrder._id.toString(),
  //           userResponsible: userResponsible.fullName,
  //         }),
  //         category: NotificationCategory.PRE_PURCHASE_ORDER,
  //       },
  //     });

  //     await this.purchaseRequestModel.findByIdAndUpdate(purchaseRequestId, {
  //       orderCreated: true,
  //     });

  //     this.eventEmitter.emit('pre-purchase-order-history', {
  //       entityId: prePurchaseOrder._id,
  //       entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
  //       userId: prePurchaseOrder.userResponsibleId,
  //       type: HistoryType.NEW,
  //       status: HistoryStatus.SUCCESS,
  //       event: 'Pre purchase order created',
  //     });

  //     this.logger.log(`Pre purchase order created for purchase request ${purchaseRequestId}`);
  //   } catch (error) {
  //     this.logger.error(error);
  //   }
  // }

  // @OnEvent('purchase-request-rejected')
  // async rejectedPurchaseRequest(purchaseRequestId: string) {
  //   console.log({ EVENT: 'purchase-request-rejected' });
  //   try {
  //     const purchaseRequest = await this.purchaseRequestModel.findById(purchaseRequestId);

  //     if (!purchaseRequest) {
  //       throw new Error('Purchase request not found');

  //       return;
  //     }

  //     const usersFilters: PositionScopeFilterDto = {
  //       companyId: purchaseRequest.companyId._id.toString(),
  //       departmentId: purchaseRequest.department._id.toString(),
  //       // areaId: purchaseRequest.area._id.toString(),
  //       positionScopeFilter: [
  //         { parentName: ParentName.PURCHASE_REQUESTS, scope: ParentScope.DEPARTMENT },
  //       ],
  //     };

  //     const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

  //     usersToNotify.push(purchaseRequest.requestBy);

  //     const userResponsible = await this.usersService.findUserById(
  //       purchaseRequest.rejectedBy._id.toString(),
  //     );

  //     await this.notificationsEvents.createNotification({
  //       users: usersToNotify,
  //       baseNotification: {
  //         title: `The purchase request #${purchaseRequest.serial ? purchaseRequest.serial : ''} has been rejected.`,
  //         message: this.notificationKeys.PURCHASE_REQUEST_REJECTED,
  //         priority: NotificationPriority.MEDIUM,
  //         type: NotificationType.REJECTED,
  //         payload: JSON.stringify({
  //           purchaseRequestSerial: purchaseRequest.serial,
  //           purchaseRequestId: purchaseRequest._id.toString(),
  //           userResponsible: userResponsible.fullName,
  //           date: purchaseRequest.createdAt.toLocaleDateString(),
  //           rejectedReason: purchaseRequest.rejectionReason,
  //         }),
  //         category: NotificationCategory.PURCHASE_REQUEST,
  //       },
  //     });

  //     this.logger.log(`Purchase request rejected for purchase request ${purchaseRequestId}`);
  //   } catch (error) {
  //     this.logger.error(error);
  //   }
  // }

  // @OnEvent('purchase-request-returned-to-correction')
  // async returnedPurchaseRequest(purchaseRequestId: string) {
  //   console.log({ EVENT: 'purchase-request-returned-to-correction' });
  //   try {
  //     const purchaseRequest = await this.purchaseRequestModel.findById(purchaseRequestId);

  //     if (!purchaseRequest) {
  //       throw new Error('Purchase request not found');

  //       return;
  //     }

  //     const usersFilters: PositionScopeFilterDto = {
  //       companyId: purchaseRequest.companyId._id.toString(),
  //       departmentId: purchaseRequest.department._id.toString(),
  //       // areaId: purchaseRequest.area._id.toString(),
  //       positionScopeFilter: [
  //         { parentName: ParentName.PURCHASE_REQUESTS, scope: ParentScope.DEPARTMENT },
  //       ],
  //     };

  //     const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

  //     usersToNotify.push(purchaseRequest.returnedToCorrectionBy);

  //     const userResponsible = await this.usersService.findUserById(
  //       purchaseRequest.returnedToCorrectionBy._id.toString(),
  //     );

  //     await this.notificationsEvents.createNotification({
  //       users: usersToNotify,
  //       baseNotification: {
  //         title: `Request #${purchaseRequest.serial ? purchaseRequest.serial : ''} has been returned to correction.`,
  //         message: this.notificationKeys.PURCHASE_REQUEST_RETURNED_TO_CORRECTION,
  //         priority: NotificationPriority.MEDIUM,
  //         type: NotificationType.RETURNED_TO_CORRECTION,
  //         payload: JSON.stringify({
  //           purchaseRequestSerial: purchaseRequest.serial,
  //           purchaseRequestId: purchaseRequest._id.toString(),
  //           userResponsible: userResponsible.fullName,
  //           date: purchaseRequest.createdAt.toLocaleDateString(),
  //           requestCorrection: purchaseRequest.requestCorrection,
  //         }),
  //         category: NotificationCategory.PURCHASE_REQUEST,
  //       },
  //     });

  //     this.logger.log(`Purchase request rejected for purchase request ${purchaseRequestId}`);
  //   } catch (error) {
  //     this.logger.error(error);
  //   }
  // }
}
