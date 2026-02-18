import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import { Role } from '@shared/schemas/role.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { PurchaseOrder } from '@shared/schemas/purchase-order.schema';

import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SupplierReviewRequestEvent {
  private readonly logger = new Logger(SupplierReviewRequestEvent.name);

  constructor(
    @InjectModel(Role.name) private roleModel: Model<Role>,
    @InjectModel(Supplier.name) private supplierModel: Model<Supplier>,
    @InjectModel(PurchaseOrder.name) private purchaseOrderModel: Model<PurchaseOrder>,
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent('supplier-review-requested')
  async handleSupplierReviewRequest(payload: {
    purchaseOrderId: string;
    supplierId: string;
    requestedBy: string;
    comment?: string;
  }) {
    try {
      this.logger.log(
        `Processing supplier review request for order ${payload.purchaseOrderId} and supplier ${payload.supplierId}`,
      );

      // Get purchase order details
      const purchaseOrder = await this.purchaseOrderModel
        .findById(payload.purchaseOrderId)
        .populate('companyId', 'name')
        .lean();

      if (!purchaseOrder) {
        this.logger.error(`Purchase order ${payload.purchaseOrderId} not found`);

        return;
      }

      // Get supplier details
      const supplier = await this.supplierModel.findById(payload.supplierId).lean();

      if (!supplier) {
        this.logger.error(`Supplier ${payload.supplierId} not found`);

        return;
      }

      // Find users with authorizer role for this company
      const authorizerRole = await this.roleModel
        .findOne({
          name: 'authorizer',
          companyId: purchaseOrder.companyId,
        })
        .lean();

      if (!authorizerRole) {
        this.logger.warn(`No authorizer role found for company ${purchaseOrder.companyId}`);

        return;
      }

      // Get users with authorizer role
      // const authorizers = await this.roleModel
      //   .findById(authorizerRole._id)
      //   .populate('users', 'fullName email')
      //   .lean();

      // if (!authorizers?.users || authorizers.users.length === 0) {
      //   this.logger.warn(`No authorizers found for role ${authorizerRole._id}`);

      //   return;
      // }

      // // Send notifications to all authorizers
      // const notificationPromises = authorizers.users.map((authorizer: any) =>
      //   this.notificationsService.create({
      //     title: 'Solicitud de Revisión de Proveedor',
      //     message: `Se requiere revisión del proveedor "${supplier.name}" para la orden de compra ${purchaseOrder.serial}. ${payload.comment || ''}`,
      //     userId: authorizer._id,
      //     type: 'supplier_review_request',
      //     metadata: {
      //       purchaseOrderId: payload.purchaseOrderId,
      //       supplierId: payload.supplierId,
      //       supplierName: supplier.name,
      //       orderSerial: purchaseOrder.serial,
      //       companyName: purchaseOrder.companyId?.name,
      //       comment: payload.comment,
      //       requestedBy: payload.requestedBy,
      //     },
      //   }),
      // );

      // await Promise.all(notificationPromises);

      // this.logger.log(
      //   `Supplier review request notifications sent to ${authorizers.users.length} authorizers`,
      // );
    } catch (error) {
      this.logger.error('Error processing supplier review request:', error);
    }
  }
}
