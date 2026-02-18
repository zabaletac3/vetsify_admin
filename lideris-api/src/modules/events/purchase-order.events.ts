import * as path from 'path';

import { BadRequestException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { HistoryEntityType, HistoryType, HistoryStatus, Currency } from '@shared/enum/generic.enum';
import {
  PurchaseOrderItemStatus,
  PurchaseOrderReceptionType,
  PurchaseOrderStatus,
} from '@shared/enum/purchase-order.enum';
import { Parents } from '@shared/schemas/parents.schema';
import { Position } from '@shared/schemas/position.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import {
  ItemPurchase,
  PurchaseRequest,
  PurchaseRequestDocument,
} from '@shared/schemas/purchase-request.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistoryDocument,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { ItemSnapshot, Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { Model, Types } from 'mongoose';
import { ParentScope } from '@shared/enum/position.enum';
import {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from '@shared/enum/notification.enum';
import { CreateNotificationDto } from '@shared/dtos/notifications/notifications.dto';
import { ResendProvider } from '@shared/providers/resend.provider';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { ReceptionPurchasingAssistantEventDto } from '@shared/dtos/events/purchase-order/reception-purchasing-assistant.dto';
import { BaseNotificationDto } from '@shared/dtos/events/notifications/base-notificaction.dto';
import { ItemModel, TaxStrategy } from '@shared/enum/quotations.enum';
import { renderTemplate } from '@shared/utils/handlebars-render';
import { Company } from '@shared/schemas/company.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { Service, ServiceDocument } from '@shared/schemas/service.schema';
import { ItemType } from '@shared/enum/quotations.enum';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { PurchaseOrderReport } from '@shared/interfaces/interface-schemas/purchase-order-populate.interface';
import { PurchaseOrderPdfData } from '@shared/interfaces/interface-schemas/purchase-order-report.interface';
import { DateTime } from 'luxon';
import { ReportService } from '@shared/services/report.service';

import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';

import { NotificationsEvents } from './notifications.events';

export interface PurchaseOrderHistoryPayload {
  entityId: Types.ObjectId;
  entityType: HistoryEntityType;
  userId: Types.ObjectId;
  type: HistoryType;
  status: HistoryStatus;
  event: string;
  timestamp?: Date;
}

export interface EmailCancellationPurchaseOrderPayload {
  purchaseOrderId: string;
  supplierId: string;
  cancellationReason: string;
  additionalObservations: string;
}

export type PurchaseOrderLean = {
  _id: string;
  status: PurchaseOrderStatus;
  quotationId: Types.ObjectId;
  companyId: {
    logo: string;
    name: string;
    email: string;
    address: string;
    secondaryLogo: string;
  };
  selectedSupplierId: {
    email: string;
    name: string;
    address: string;
    contactInformation: {
      email: string;
    }[];
  };
  requestBy: {
    email: string;
    fullName: string;
  };
  serial: string;
  orderDate: Date;
  cancellationReason: string;
  additionalObservations: string;
  items: ItemSnapshot[];
};

@Injectable()
export class PurchaseOrderEvents {
  private logger = new Logger(PurchaseOrderEvents.name);

  private readonly notificationKeys = {
    PURCHASE_ORDER_GESTIONED_BY_MANAGER: 'PURCHASE_ORDER_GESTIONED_BY_MANAGER',
    PURCHASE_ORDER_GESTIONED_BY_REQUEST_USER: 'PURCHASE_ORDER_GESTIONED_BY_REQUEST_USER',
    PURCHASE_ORDER_DELIVERED_SUCCESSFULLY: 'PURCHASE_ORDER_DELIVERED_SUCCESSFULLY',
    PURCHASE_ORDER_RECEPTION_CONFIRMED_COMPLETE: 'PURCHASE_ORDER_RECEPTION_CONFIRMED_COMPLETE',
    PURCHASE_ORDER_RECEPTION_CONFIRMED_PARTIAL: 'PURCHASE_ORDER_RECEPTION_CONFIRMED_PARTIAL',
    PURCHASE_ORDER_RECEPTION_REJECTED: 'PURCHASE_ORDER_RECEPTION_REJECTED',
  };

  constructor(
    private readonly reportService: ReportService,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectModel(PurchaseWorkflowHistory.name)
    private readonly purchaseWorkflowHistoryModel: Model<PurchaseWorkflowHistoryDocument>,
    @InjectModel(PrePurchaseOrder.name)
    private prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(Quotation.name)
    private quotationModel: Model<QuotationDocument>,
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequestDocument>,
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    private readonly notificationsService: NotificationsService,
    @InjectModel(Supplier.name)
    private supplierModel: Model<Supplier>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    private readonly resendProvider: ResendProvider,
    private readonly usersService: UsersService,
    private readonly notificationsEvents: NotificationsEvents,
  ) {}

  @OnEvent('purchase-order-history')
  async handlePurchaseOrderHistory(payload: PurchaseOrderHistoryPayload) {
    try {
      this.logger.log(`Processing purchase order history event: ${payload.event}`);

      if (
        !payload.entityId ||
        !payload.entityType ||
        !payload.userId ||
        !payload.type ||
        !payload.status ||
        !payload.event
      ) {
        this.logger.error('Invalid payload: missing required fields', payload);

        return;
      }

      const historyEntry: PurchaseWorkflowHistory = {
        entityId: payload.entityId,
        entityType: payload.entityType,
        userId: payload.userId,
        type: payload.type,
        status: payload.status,
        event: payload.event,
        timestamp: payload.timestamp || new Date(),
      };

      const purchaseWorkflowHistory = await this.purchaseWorkflowHistoryModel.create(historyEntry);

      let purchaseOrderId: Types.ObjectId;

      if (payload.entityType === HistoryEntityType.PURCHASE_ORDER) {
        purchaseOrderId = payload.entityId;
      } else {
        this.logger.error(`Unsupported entity type: ${payload.entityType}`);
        throw new Error(`Unsupported entity type: ${payload.entityType}`);
      }

      const updatedOrder = await this.purchaseOrderModel.findByIdAndUpdate(
        purchaseOrderId,
        {
          $push: {
            history: purchaseWorkflowHistory._id,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!updatedOrder) {
        this.logger.error(`Purchase order not found: ${purchaseOrderId}`);
        throw new Error(`Purchase order not found: ${purchaseOrderId}`);
      }

      this.logger.log(`Successfully added history entry to purchase order: ${purchaseOrderId}`);

      return {
        success: true,
        purchaseOrderId,
        historyEntry,
      };
    } catch (error) {
      this.logger.error('Error processing purchase order history event:', error);
      throw error;
    }
  }

  @OnEvent('quotation-approved')
  async handlePurchaseOrder(quotationId: string, user?: string) {
    try {
      this.logger.log(`Processing quotation approved event: ${quotationId}`);

      const quotation = await this.quotationModel.findById(quotationId);

      if (!quotation) {
        this.logger.error(`Quotation not found: ${quotationId}`);

        return;
      }

      // Diagnostic logging
      this.logger.log(`Processing quotation ${quotationId}:`, {
        itemsCount: quotation.items?.length,
        taxStrategy: quotation.taxStrategy,
        globalTaxRate: quotation.globalTaxRate,
        hasSummary: !!quotation.summary,
        summaryTotal: quotation.summary?.total,
      });

      const prePurchaseOrder = await this.prePurchaseOrderModel.findById(
        quotation.prePurchaseOrderId,
      );

      if (!prePurchaseOrder) {
        this.logger.error(`Pre-purchase order not found: ${quotationId}`);
      }

      const purchaseRequest = await this.purchaseRequestModel.findById(
        prePurchaseOrder.purchaseRequestId,
      );

      if (!purchaseRequest) {
        this.logger.error(`Purchase request not found: ${prePurchaseOrder.purchaseRequestId}`);
      }

      // Calculate tax breakdown (required by PurchaseOrder schema)
      let taxExemptAmount = 0;
      let taxableBase = 0;

      if (quotation.taxStrategy === TaxStrategy.GLOBAL && quotation.globalTaxRate) {
        quotation.items.forEach((item) => {
          const itemSubtotal = item.unitPrice * item.quantity;

          if (quotation.globalTaxRate === 0) {
            taxExemptAmount += itemSubtotal;
          } else {
            taxableBase += itemSubtotal;
          }
        });
      } else if (quotation.taxStrategy === TaxStrategy.PER_ITEM) {
        quotation.items.forEach((item) => {
          const itemSubtotal = item.unitPrice * item.quantity;

          if (item.taxRate) {
            taxableBase += itemSubtotal;
          } else {
            taxExemptAmount += itemSubtotal;
          }
        });
      } else {
        // No taxStrategy: all is tax-exempt
        const subtotal = quotation.items.reduce(
          (acc, item) => acc + item.unitPrice * item.quantity,
          0,
        );

        taxExemptAmount = subtotal;
      }

      let summary;

      if (quotation.summary) {
        // Use existing quotation summary but add required PurchaseOrder fields
        this.logger.log(`Using existing quotation summary for ${quotationId}`);
        summary = {
          subtotal: quotation.summary.subtotal || 0,
          totalDiscount: quotation.summary.totalDiscount || 0,
          taxExemptAmount: Math.round(taxExemptAmount * 100) / 100,
          taxableBase: Math.round(taxableBase * 100) / 100,
          taxAmount: quotation.summary.taxAmount || 0,
          taxRate: quotation.taxStrategy === TaxStrategy.GLOBAL ? quotation.globalTaxRate : null,
          shippingCost: quotation.summary.shippingCost || 0,
          total: quotation.summary.total || 0,
        };
      } else {
        // Calculate summary locally if quotation doesn't have one
        this.logger.log(`Calculating summary locally for ${quotationId}`);

        const subtotal = quotation.items.reduce(
          (acc, item) => acc + item.unitPrice * item.quantity,
          0,
        );

        let taxAmount = 0;
        let taxExemptAmount = 0;
        let taxableBase = 0;

        if (quotation.taxStrategy === TaxStrategy.GLOBAL && quotation.globalTaxRate) {
          // Global tax strategy
          quotation.items.forEach((item) => {
            const itemSubtotal = item.unitPrice * item.quantity;

            if (quotation.globalTaxRate === 0) {
              taxExemptAmount += itemSubtotal;
            } else {
              taxableBase += itemSubtotal;
            }
          });

          taxAmount = (subtotal * quotation.globalTaxRate) / 100;
        } else if (quotation.taxStrategy === TaxStrategy.PER_ITEM) {
          // Per-item tax strategy
          taxAmount = quotation.items.reduce((acc, item) => {
            const itemSubtotal = item.unitPrice * item.quantity;

            if (item.taxRate) {
              taxableBase += itemSubtotal;

              return acc + (itemSubtotal * item.taxRate) / 100;
            } else {
              taxExemptAmount += itemSubtotal;

              return acc;
            }
          }, 0);
        } else {
          // No taxStrategy: assume tax-exempt
          this.logger.warn(`No taxStrategy for quotation ${quotationId}, assuming tax-exempt`);
          taxExemptAmount = subtotal;
        }

        const globalDiscountPercentage = quotation.globalDiscountPercentage || 0;
        const baseForDiscount = subtotal + taxAmount;
        const totalDiscount = +((baseForDiscount * globalDiscountPercentage) / 100).toFixed(2);

        const shippingCost = quotation.shippingCost || 0;

        const total = subtotal + taxAmount - totalDiscount + shippingCost;

        summary = {
          subtotal: Math.round(subtotal * 100) / 100,
          totalDiscount: Math.round(totalDiscount * 100) / 100,
          taxExemptAmount: Math.round(taxExemptAmount * 100) / 100,
          taxableBase: Math.round(taxableBase * 100) / 100,
          taxAmount: Math.round(taxAmount * 100) / 100,
          taxRate: quotation.taxStrategy === TaxStrategy.GLOBAL ? quotation.globalTaxRate : null,
          shippingCost: shippingCost,
          total: Math.round(total * 100) / 100,
        };
      }

      const itemsPurchaseOrder = quotation.items.map((item) => {
        if (quotation.taxStrategy === TaxStrategy.GLOBAL) {
          item.taxRate = quotation?.globalTaxRate || 0;
          item.status = PurchaseOrderItemStatus.PENDING;
        }

        console.log({
          ...item,
          itemModel: item.type === ItemType.PRODUCT ? ItemModel.PRODUCT : ItemModel.SERVICE,
          quantityPendingReceipt: item.quantity,
          quantityReceived: 0,
          quantityPendingDelivery: 0,
          quantityDelivered: 0,
        });

        return {
          ...item,
          itemModel: item.type === ItemType.PRODUCT ? ItemModel.PRODUCT : ItemModel.SERVICE,
          quantityPendingReceipt: item.quantity,
          quantityReceived: 0,
          quantityPendingDelivery: 0,
          quantityDelivered: 0,
        };
      });

      const purchaseOrder: PurchaseOrder = {
        companyId: new Types.ObjectId(prePurchaseOrder.companyId),
        purchaseRequestId: new Types.ObjectId(prePurchaseOrder.purchaseRequestId),
        quotationId: new Types.ObjectId(quotationId),
        items: itemsPurchaseOrder,
        totalAmount: quotation?.summary?.total || 0,
        taxes: quotation?.summary?.taxAmount || 0,
        currency: Currency.COP,
        paymentMethod: quotation?.paymentMethod || null,
        paymentType: quotation?.paymentTerms?.method || null,
        creditDays: quotation?.paymentTerms?.creditDays || null,
        paymentSupportDocuments: [],
        summary: summary,
        requestBy: new Types.ObjectId(purchaseRequest.requestBy),
        selectedSupplierId: new Types.ObjectId(quotation?.supplierId),
        status: PurchaseOrderStatus.new,
        signatureBy: [],
        paymentTerms: '',
        orderDate: new Date(),
        approvedBy: new Types.ObjectId(user),
        approvedDate: new Date(),
        priority: prePurchaseOrder?.priority,
        createdBy: new Types.ObjectId(user),
        responsibleDepartment: new Types.ObjectId(prePurchaseOrder?.departmentId),
        areaId: new Types.ObjectId(prePurchaseOrder?.areaId),
        documentUrls: [],
      };

      const purchaseOrderCreated = await this.purchaseOrderModel.create(purchaseOrder);

      const dataForPdf = await this.fillPurchaseOrderInfo(purchaseOrderCreated._id);

      const buffer = await this.reportService.generatePdf(dataForPdf);

      const purchaseOrderSaved = await this.purchaseOrderModel
        .findById(purchaseOrderCreated._id)
        .populate({
          path: 'companyId',
          model: Company.name,
          select: 'logo name email address secondaryLogo',
        })
        .populate({
          path: 'selectedSupplierId',
          model: Supplier.name,
          select: 'name email',
        })
        .populate({
          path: 'requestBy',
          model: User.name,
          select: 'fullName email',
        })
        .lean<PurchaseOrderLean>();

      const templatePath = path.join(
        process.cwd(),
        'src',
        'shared',
        'templates',
        'purchase-order-approved.hbs',
      );

      this.resendProvider.sendGenericEmail({
        email: purchaseOrderSaved.selectedSupplierId.email,
        html: await renderTemplate(templatePath, {
          companyLogoUrl: purchaseOrderSaved.companyId.logo,
          secondaryLogoUrl:
            purchaseOrderSaved.companyId.secondaryLogo || purchaseOrderSaved.companyId.logo,
          serial: purchaseOrderSaved.serial,
          emissionDate: purchaseOrderSaved.orderDate.toLocaleDateString(),
          companyName: purchaseOrderSaved.companyId.name,
          companyEmail: purchaseOrderSaved.companyId.email,
          companyAddress: purchaseOrderSaved.companyId.address,
          supplierName: purchaseOrderSaved.selectedSupplierId.name,
        }),
        subject: 'Solicitud de compra aprobada',
        attachments: [
          {
            filename: `purchase-order-${purchaseOrderSaved.serial}.pdf`,
            content: buffer,
          },
        ],
      });

      const itemsApproved = quotation.items.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        purchaseOrderId: purchaseOrderCreated._id,
      }));

      console.log({ itemsApproved });

      await this.registerApprovedItems(prePurchaseOrder._id, itemsApproved);

      this.logger.log(`Purchase order created`);
    } catch (error) {
      console.log(error);
      this.logger.error('Error processing quotation approved event:', error);
    }
  }

  async registerApprovedItems(
    preOrderId: Types.ObjectId,
    itemsApproved: Array<{
      itemId: Types.ObjectId;
      quantity: number;
      purchaseOrderId: Types.ObjectId;
    }>,
  ): Promise<void> {
    try {
      const preOrder = await this.prePurchaseOrderModel.findById(preOrderId);

      if (!preOrder) {
        this.logger.error(`Pre-purchase order not found: ${preOrderId}`);

        return;
      }

      for (const ap of itemsApproved) {
        const preOrderItem = preOrder.items.find((item: ItemPurchase) => {
          const itemId = item.type === PurchaseItemType.product ? item.idProduct : item.idService;

          return itemId.toString() === ap.itemId.toString();
        });

        if (!preOrderItem) {
          this.logger.error(`Item not in preOrder: ${ap.itemId}`);
          continue;
        }

        if (ap.quantity > preOrderItem.pendingApproval) {
          this.logger.error(
            `Quantity to approve is more than pendingApproval: ${ap.quantity} > ${preOrderItem.pendingApproval}`,
          );
          continue;
        }

        preOrderItem.quantityApproved = (preOrderItem.quantityApproved || 0) + ap.quantity;
        preOrderItem.pendingApproval = (preOrderItem.pendingApproval || 0) - ap.quantity;

        if (!preOrderItem.purchaseOrderIds) preOrderItem.purchaseOrderIds = [];
        if (!preOrderItem.purchaseOrderIds.some((id) => id.equals(ap.purchaseOrderId))) {
          preOrderItem.purchaseOrderIds.push(ap.purchaseOrderId);
        }
      }

      const preOrderSaved = await preOrder.save();

      this.logger.log(`PreOrder updated: ${preOrderSaved._id}`);
    } catch (error) {
      console.log(error);
      this.logger.error('Error registering approved items:', error);
    }
  }

  @OnEvent('notification-supplier-authorization-request')
  async handleNotificationSupplierAuthorizationRequest(purchaseOrderId: string, userId: string) {
    try {
      this.logger.log(
        `Processing notification supplier authorization request event: ${purchaseOrderId}`,
      );

      const [purchaseOrder, user] = await Promise.all([
        this.purchaseOrderModel.findById(purchaseOrderId),
        this.userModel.findById(userId),
      ]);

      if (!purchaseOrder) this.logger.error(`Purchase order not found: ${purchaseOrderId}`);

      if (!user) this.logger.error(`User not found: ${userId}`);

      type ParentScopeResponse = {
        _id: string;
        fullName: string;
        position: [
          parentScopes: [
            {
              parentId: {
                _id: string;
                name: string;
              };
              companyId: string;
              scope: string;
            },
          ],
        ];
      };

      const managers = await this.userModel
        .find({}, { _id: 1, position: 1, fullName: 1 })
        .populate({
          path: 'position',
          model: Position.name,
          populate: {
            path: 'parentScopes.parentId',
            model: Parents.name,
            select: 'name',
          },
          select: 'parentScopes',
        })
        .lean<ParentScopeResponse[]>();

      const requestOrderUser = await this.userModel.exists({ _id: purchaseOrder.requestBy });

      const parentName = 'purchase-order';
      const scopes = [ParentScope.ALL, ParentScope.COMPANY];

      // Tomar todos los que tienen position.parentId.name === purchase-order y el scope en all
      const managersScopeAll = managers.flatMap((manager) => {
        if (!Array.isArray(manager.position)) return [];

        const matchingScopes = manager.position.flatMap((position: any) => {
          if (!Array.isArray(position.parentScopes)) return [];

          return position.parentScopes.filter(
            (parentScope: any) =>
              parentScope?.parentId?.name === parentName && scopes.includes(parentScope?.scope),
          );
        });

        if (matchingScopes.length === 0) return [];

        return [
          {
            _id: manager._id,
            fullName: manager.fullName,
            scopes: matchingScopes.map((scope) => ({
              parentId: {
                _id: scope.parentId._id,
                name: scope.parentId.name,
              },
              scope: scope.scope,
              companyId: scope.companyId,
            })),
          },
        ];
      });

      for (const manager of managersScopeAll) {
        const notification: CreateNotificationDto = {
          userId: manager._id.toString(),
          type: NotificationType.GESTIONED,
          category: NotificationCategory.PURCHASE_ORDER,
          title: `Purchase order ${purchaseOrder.serial} in management`,
          message: this.notificationKeys.PURCHASE_ORDER_GESTIONED_BY_MANAGER,
          payload: JSON.stringify({
            purchaseOrderSerial: purchaseOrder.serial,
            userName: user?.fullName,
            purchaseOrderId: purchaseOrder._id.toString(),
            date: purchaseOrder.orderDate.toLocaleDateString(),
          }),
          priority: NotificationPriority.MEDIUM,
        };

        await this.notificationsService.create(notification);
      }
      const notificationRequestUser: CreateNotificationDto = {
        userId: requestOrderUser._id.toString(),
        type: NotificationType.GESTIONED,
        category: NotificationCategory.PURCHASE_ORDER,
        title: `Purchase order ${purchaseOrder.serial} in management`,
        message: this.notificationKeys.PURCHASE_ORDER_GESTIONED_BY_REQUEST_USER,
        payload: JSON.stringify({
          purchaseOrderSerial: purchaseOrder.serial,
          purchaseOrderId: purchaseOrder._id.toString(),
          userName: user?.fullName,
          estimatedDelivery: purchaseOrder.estimatedDelivery?.toLocaleDateString(),
        }),
        priority: NotificationPriority.MEDIUM,
      };

      await this.notificationsService.create(notificationRequestUser);
    } catch (error) {
      this.logger.error(
        'Error processing notification supplier authorization request event:',
        error,
      );
    }
  }

  @OnEvent('email-cancellation-purchase-order')
  async handleEmailCancellationPurchaseOrder(payload: EmailCancellationPurchaseOrderPayload) {
    {
      try {
        this.logger.log(
          `Processing email cancellation purchase order event: ${payload.purchaseOrderId}`,
        );

        const purchaseOrder = await this.purchaseOrderModel
          .findById(payload.purchaseOrderId)
          .populate({
            path: 'companyId',
            model: Company.name,
            select: 'logo name address email secondaryLogo',
          })
          .populate({
            path: 'selectedSupplierId',
            model: Supplier.name,
            select: 'email name address',
          })
          .lean<PurchaseOrderLean>();

        if (!purchaseOrder)
          this.logger.error(`Purchase order not found: ${payload.purchaseOrderId}`);

        const supplier = await this.supplierModel.findById(purchaseOrder.selectedSupplierId, {
          _id: 1,
          email: 1,
        });

        if (!supplier) this.logger.error(`Supplier not found: ${purchaseOrder.selectedSupplierId}`);

        const templatePath = path.join(
          process.cwd(),
          'src',
          'shared',
          'templates',
          'order-rejected-email.hbs',
        );

        this.resendProvider.sendGenericEmail({
          email: purchaseOrder.selectedSupplierId.email,
          html: await renderTemplate(templatePath, {
            companyLogoUrl: purchaseOrder.companyId.logo,
            secondaryLogoUrl: purchaseOrder.companyId.secondaryLogo || purchaseOrder.companyId.logo,
            serial: purchaseOrder.serial,
            emissionDate: purchaseOrder.orderDate.toLocaleDateString(),
            companyName: purchaseOrder.companyId.name,
            companyEmail: purchaseOrder.companyId.email,
            companyAddress: purchaseOrder.companyId.address,
            cancellationReason: payload.cancellationReason,
            additionalObservations: payload.additionalObservations,
            supplierName: purchaseOrder.selectedSupplierId.name,
          }),
          subject: 'Solicitud de compra cancelada',
        });
      } catch (error) {
        this.logger.error('Error processing email cancellation purchase order event:', error);
      }
    }
  }

  @OnEvent('notification-purchase-order-reception-rejected')
  async handleEmailPurchaseOrderReceptionRejected(purchaseOrderId: string) {
    {
      try {
        this.logger.log(`Processing email cancellation purchase order event: ${purchaseOrderId}`);

        const purchaseOrder = await this.purchaseOrderModel
          .findById(purchaseOrderId)
          .populate({
            path: 'companyId',
            model: Company.name,
            select: 'logo name address email secondaryLogo',
          })
          .populate({
            path: 'selectedSupplierId',
            model: Supplier.name,
            select: 'email name address',
          })
          .lean<PurchaseOrderLean>();

        if (!purchaseOrder) this.logger.error(`Purchase order not found: ${purchaseOrderId}`);

        const supplier = await this.supplierModel.findById(purchaseOrder.selectedSupplierId, {
          _id: 1,
          email: 1,
        });

        if (!supplier) this.logger.error(`Supplier not found: ${purchaseOrder.selectedSupplierId}`);

        const templatePath = path.join(
          process.cwd(),
          'src',
          'shared',
          'templates',
          'order-reception-rejected-email.hbs',
        );

        this.resendProvider.sendGenericEmail({
          email: purchaseOrder.selectedSupplierId.email,
          html: await renderTemplate(templatePath, {
            companyLogoUrl: purchaseOrder.companyId.logo,
            secondaryLogoUrl: purchaseOrder.companyId.secondaryLogo || purchaseOrder.companyId.logo,
            serial: purchaseOrder.serial,
            emissionDate: purchaseOrder.orderDate.toLocaleDateString(),
            companyName: purchaseOrder.companyId.name,
            companyEmail: purchaseOrder.companyId.email,
            companyAddress: purchaseOrder.companyId.address,
            supplierName: purchaseOrder.selectedSupplierId.name,
          }),
          subject: 'Solicitud de compra cancelada',
        });
      } catch (error) {
        this.logger.error('Error processing email cancellation purchase order event:', error);
      }
    }
  }

  @OnEvent('notification-reception-purchasing-assistant')
  async notificationReceptionPurchasingAssistant(payload: ReceptionPurchasingAssistantEventDto) {
    const { purchaseOrderId, userId, typeReception } = payload;

    const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId.toString());

    const userResponsible = await this.usersService.findUserById(userId.toString());

    if (!purchaseOrder) {
      throw new HttpException(
        'Purchase order ' + purchaseOrderId + ' not found',
        HttpStatus.NOT_FOUND,
      );
    }

    const baseNotification = this.createBaseNotification(
      purchaseOrder,
      userResponsible,
      typeReception,
    );

    await this.notificationsEvents.createNotification({
      users: [purchaseOrder.requestBy._id],
      baseNotification: baseNotification,
    });
  }

  @OnEvent('notification-purchase-order-request-received')
  async notificationPurchaseOrderRequestReceived(payload: ReceptionPurchasingAssistantEventDto) {
    const { purchaseOrderId, userId, typeReception } = payload;

    const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId.toString());

    const userResponsible = await this.usersService.findUserById(userId.toString());

    if (!purchaseOrder) {
      throw new HttpException(
        'Purchase order ' + purchaseOrderId + ' not found',
        HttpStatus.NOT_FOUND,
      );
    }

    await this.notificationsEvents.createNotification({
      users: [purchaseOrder.requestBy._id, new Types.ObjectId(userId)],
      baseNotification: {
        title: 'Purchase order delivered.',
        message: this.notificationKeys.PURCHASE_ORDER_DELIVERED_SUCCESSFULLY,
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.ACCEPTED,
        payload: JSON.stringify({
          purchaseOrderSerial: purchaseOrder.serial,
          purchaseOrderId: purchaseOrder._id.toString(),
          userName: userResponsible.fullName,
          date: purchaseOrder.orderDate.toLocaleDateString(),
        }),
        category: NotificationCategory.PURCHASE_ORDER,
      },
    });
  }

  private createBaseNotification(
    purchaseOrder: PurchaseOrderDocument,
    userResponsible: User,
    typeReception: PurchaseOrderReceptionType,
  ) {
    const baseNotification = new BaseNotificationDto();

    switch (typeReception) {
      case PurchaseOrderReceptionType.COMPLETED:
        baseNotification.title =
          'Purchase received, pending delivery to the requesting department.';
        baseNotification.message =
          this.notificationKeys.PURCHASE_ORDER_RECEPTION_CONFIRMED_COMPLETE;
        baseNotification.priority = NotificationPriority.MEDIUM;
        baseNotification.type = NotificationType.ACCEPTED;
        baseNotification.payload = JSON.stringify({
          purchaseOrderSerial: purchaseOrder.serial,
          purchaseOrderId: purchaseOrder._id.toString(),
          userName: userResponsible.fullName,
          date: purchaseOrder.orderDate.toLocaleDateString(),
        });
        break;
      case PurchaseOrderReceptionType.PARTIAL:
        baseNotification.title = 'Purchase receipt confirmed with missing items.';
        baseNotification.message = this.notificationKeys.PURCHASE_ORDER_RECEPTION_CONFIRMED_PARTIAL;
        baseNotification.priority = NotificationPriority.MEDIUM;
        baseNotification.type = NotificationType.ACCEPTED;
        baseNotification.payload = JSON.stringify({
          purchaseOrderSerial: purchaseOrder.serial,
          purchaseOrderId: purchaseOrder._id.toString(),
          userName: userResponsible.fullName,
          date: purchaseOrder.orderDate.toLocaleDateString(),
        });
        break;
      case PurchaseOrderReceptionType.REJECTED:
        baseNotification.title = 'Purchase receipt rejected.';
        baseNotification.message = this.notificationKeys.PURCHASE_ORDER_RECEPTION_REJECTED;
        baseNotification.priority = NotificationPriority.MEDIUM;
        baseNotification.type = NotificationType.REJECTED;
        baseNotification.payload = JSON.stringify({
          purchaseOrderSerial: purchaseOrder.serial,
          purchaseOrderId: purchaseOrder._id.toString(),
          userName: userResponsible.fullName,
          date: purchaseOrder.orderDate.toLocaleDateString(),
        });
        break;
    }

    baseNotification.category = NotificationCategory.PURCHASE_ORDER;

    return baseNotification;
  }

  /**
   * Updates lastPurchaseDate and lastPurchasePrice for products and services
   * @param items - Array of quotation items
   * @param purchaseDate - Date of the purchase order
   */
  @OnEvent('update-items-last-purchase-info')
  private async updateLastPurchaseInfo(event: { items: any[]; purchaseDate: Date }): Promise<void> {
    try {
      this.logger.log(`Updating last purchase info for ${event.items.length} items`);

      // Process items in parallel for better performance
      for (const item of event.items) {
        try {
          const updateData = {
            lastPurchaseDate: event.purchaseDate,
            lastPurchasePrice: item.unitPrice,
            isActive: true,
          };

          // Determine item type based on the quotation item structure
          // The quotation items have 'type' field that indicates 'product' or 'service'
          if (item.type === ItemType.PRODUCT || item.type === 'product') {
            try {
              await this.productModel.findByIdAndUpdate(item.itemId, updateData, {
                new: true,
                runValidators: true,
              });
            } catch (productError) {
              console.error('PRODUCT ERROR', productError);
              this.logger.error(`Error updating product ${item.itemId}:`, productError);
            }
            this.logger.log(`Updated product ${item.itemId} with last purchase info`);
          } else if (item.type === ItemType.SERVICE || item.type === 'service') {
            try {
              await this.serviceModel.findByIdAndUpdate(item.itemId, updateData, {
                new: true,
                runValidators: true,
              });
            } catch (serviceError) {
              console.error('SERVICE ERROR', serviceError);
              this.logger.error(`Error updating service ${item.itemId}:`, serviceError);
            }
            this.logger.log(`Updated service ${item.itemId} with last purchase info`);
          } else {
            this.logger.warn(`Unknown item type: ${item.type} for item ${item.itemId}`);
          }
        } catch (itemError) {
          console.error(itemError);
          this.logger.error(`Error updating item ${item.itemId}:`, itemError);
        }
      }

      this.logger.log(`Completed updating last purchase info for all items`);
    } catch (error) {
      console.error('ERROR EN EL EVENTO', error);
      this.logger.error('Error updating last purchase info:', error);
    }
  }

  async fillPurchaseOrderInfo(purchaseOrderId: Types.ObjectId): Promise<PurchaseOrderPdfData> {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate([
          {
            path: 'selectedSupplierId',
            model: 'Supplier',
            select: 'name address contactInformation identificationNumber',
          },
          {
            path: 'companyId',
            model: 'Company',
            select: 'name address nit logo secondaryLogo city phone',
          },
          {
            path: 'quotationId',
            model: Quotation.name,
            select: 'summary',
          },
          {
            path: 'items.itemId',
          },
        ])
        .lean<PurchaseOrderReport>();

      console.log('PURCHASE ORDER', purchaseOrder);

      const dataForPdf: PurchaseOrderPdfData = {
        company: {
          name: purchaseOrder.companyId.name.toUpperCase(),
          address: purchaseOrder.companyId.address,
          phone: purchaseOrder.companyId.phone,
          nit: purchaseOrder.companyId.nit,
          city: purchaseOrder.companyId?.city?.toUpperCase(),
          logoUrl: purchaseOrder.companyId.secondaryLogo,
        },
        metadata: {
          documentCode: 'FCP-007',
          version: '3',
          issueDate: purchaseOrder.orderDate
            ? DateTime.fromJSDate(new Date(purchaseOrder.orderDate)).toFormat('dd/MM/yyyy')
            : DateTime.fromJSDate(new Date()).toFormat('dd/MM/yyyy'),
          orderNumber: purchaseOrder.serial,
          currentPage: 1,
          totalPages: 1,
          documentTitle: 'ORDEN DE COMPRA ORIGINAL',
        },
        supplier: {
          nit: purchaseOrder.selectedSupplierId.identificationNumber,
          supplierName: purchaseOrder.selectedSupplierId.name,
          contactPerson: purchaseOrder.selectedSupplierId.contactInformation[0].area,
          address: purchaseOrder.selectedSupplierId.contactInformation[0].address,
          phone: purchaseOrder.selectedSupplierId.contactInformation[0].phone,
          city: purchaseOrder.selectedSupplierId.contactInformation[0].city,
          requestingArea: purchaseOrder.selectedSupplierId.contactInformation[0].area,
          cityDateTime: purchaseOrder.selectedSupplierId.contactInformation[0].city,
        },
        items: purchaseOrder.items.map((item: any) => ({
          itemCode: item?.itemId?._id.toString().slice(0, 4).toUpperCase(),
          description: item.name,
          unit: item.quantity,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate,
          discount: 0,
          subtotal: item.unitPrice * item.quantity,
          totalWithTax: item.unitPrice * item.quantity * (1 + item.taxRate / 100),
        })),
        paymentConditions: {
          paymentTerms: purchaseOrder.paymentTerms,
          additionalDays: '0',
          deliveryDate: DateTime.fromJSDate(purchaseOrder?.estimatedDelivery).toFormat(
            'dd/MM/yyyy',
          ),
          deliveryCity: purchaseOrder.selectedSupplierId.contactInformation[0].city,
          deliveryAddress: purchaseOrder.selectedSupplierId.contactInformation[0].address,
          observations: purchaseOrder?.additionalObservations,
          accountingCode: purchaseOrder.serial,
        },
        summary: {
          subtotal: purchaseOrder.summary.subtotal,
          discount: purchaseOrder.summary.totalDiscount,
          taxExemptAmount: purchaseOrder.summary.taxExemptAmount,
          taxableBase: purchaseOrder.summary.taxableBase,
          taxPercentage: purchaseOrder.summary.taxRate,
          taxAmount: purchaseOrder.summary.taxAmount,
          shippingCost: purchaseOrder.summary.shippingCost,
          total: purchaseOrder.summary.total,
        },
        signatures: {
          preparedByName: 'CHACON. I, LESDYS RASHELLE',
          preparedByLabel: 'Elaborado por',
          approvedByName: '',
          approvedByLabel: 'Aprobado Por',
        },
        footer: {
          legalText:
            'LAS ESPECIFICACIONES DE LA MERCANCIA ANOTADAS EN ESTA ORDEN, DEBERAN SER IGUALES A LOS SUMINISTRADO Y COINCIDIR CON LA FACTURA. FAVOR ANOTAR EL NUMERO ' +
            'DE ESTA ORDEN EN LAS FACTURAS, PLANILLAS, REMISIONES Y DEMAS DOCUMENTOS. LAS COMPRAS QUE SE EFECTUEN CON LA PRESENTE ORDEN SERAN PAGADAS CON EL ' +
            'VALOR NETO, DESCUENTOS E IMPUESTOS QUE EN ELLA APAREZCAN. PASADAS LAS FECHAS DE ENTREGA ESTIPULADAS EN LA MISMA, NOS RESERVAREMOS EL DERECHO DE ' +
            'RECIBIR LA MERCANCIA. DE NO ESTAR DE ACUERDO CON ESTA ORDEN FAVOR NO ACEPTARLA.',
          dateLocale: 'es-CO',
          includeGenerationDate: true,
        },
      };

      console.log('DATA FOR PDF', dataForPdf);

      return dataForPdf;
    } catch (error) {
      console.error('ERROR EN EL EVENTO', error);
      this.logger.error('Error filling purchase order info:', error);
    }
  }
}
