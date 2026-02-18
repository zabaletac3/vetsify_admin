import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { DeliverOrderDto } from '@shared/dtos/purchase-order/deliver-order.dto';
import { VerifyOtpDeliveryDto } from '@shared/dtos/purchase-order/verify-otp-delivery.dto';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import {
  PurchaseOrderItemStatus,
  PurchaseOrderReceptionType,
  PurchaseOrderStatus,
} from '@shared/enum/purchase-order.enum';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import { Model, Types } from 'mongoose';
import { CancelOrderDto } from '@shared/dtos/purchase-order/cancel-order.dto';
import { RescheduleDeliveryDto } from '@shared/dtos/purchase-order/reschedule-delivery.dto';
import { DeliveryObservationsDto } from '@shared/dtos/purchase-order/delivery-observations.dto';
import { PurchaseOrderDeliveryHandle } from '@shared/dtos/purchase-order/purchase-order.dtos';

import { DeliveryNotificationService } from './delivery-notification.service';

@Injectable()
export class DeliveryHandleService {
  private readonly logger = new Logger(DeliveryHandleService.name);

  constructor(
    @InjectModel(PurchaseOrder.name)
    private purchaseOrderModel: Model<PurchaseOrder>,
    private readonly eventEmitter: EventEmitter2,
    private readonly deliveryNotificationService: DeliveryNotificationService,
  ) {}

  /**
   * Handles the delivery of a purchase order
   * @param purchaseOrderDeliveryHandle - Purchase order delivery handle
   * @param userId - User ID
   * @returns Promise with delivery information
   * @throws HttpException if purchase order is not found or operation fails
   */
  async handleDelivery(purchaseOrderDeliveryHandle: PurchaseOrderDeliveryHandle, userId?: string) {
    const purchaseOrder = await this.purchaseOrderModel
      .findById(purchaseOrderDeliveryHandle.purchaseOrderId, { history: 0 })
      .lean<PurchaseOrderDocument>();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found');
    }

    const actions: Record<
      string,
      (handle: PurchaseOrderDeliveryHandle, po: PurchaseOrder, userId?: string) => Promise<any>
    > = {
      'init-delivery': (handle, po, userId) => {
        if (!handle.deliverOrderDto) {
          throw new BadRequestException('deliverOrderDto is required for init-delivery action');
        }

        return this.initDelivery(handle.purchaseOrderId, handle.deliverOrderDto, userId);
      },

      'complete-delivery': (handle, po, userId) => {
        if (!handle.verifyOtpDeliveryDto) {
          throw new BadRequestException(
            'verifyOtpDeliveryDto is required for complete-delivery action',
          );
        }

        return this.completeDelivery(handle.purchaseOrderId, handle.verifyOtpDeliveryDto, userId);
      },

      reject: (handle, po, userId) => {
        if (!handle.cancelOrderDto) {
          throw new BadRequestException('cancelOrderDto is required for reject action');
        }

        return this.reject(po as PurchaseOrderDocument, handle.cancelOrderDto, userId!);
      },

      reschedule: (handle, po, userId) => {
        if (!handle.rescheduleDeliveryDto) {
          throw new BadRequestException('rescheduleDeliveryDto is required for reschedule action');
        }

        return this.reschedule(handle.purchaseOrderId, handle.rescheduleDeliveryDto, userId!);
      },

      'update-delivery-observations': (handle, po, userId) => {
        if (!handle.deliveryObservationsDto) {
          throw new BadRequestException(
            'deliveryObservationsDto is required for update-delivery-observations action',
          );
        }

        return this.updateDeliveryObservations(
          handle.purchaseOrderId,
          handle.deliveryObservationsDto,
          userId!,
        );
      },
    };

    const handler = actions[purchaseOrderDeliveryHandle.action];

    if (!handler) {
      throw new BadRequestException(`Unknown action: ${purchaseOrderDeliveryHandle.action}`);
    }

    return handler(purchaseOrderDeliveryHandle, purchaseOrder, userId);
  }

  private async initDelivery(
    purchaseOrderId: string,
    deliverOrderDto: DeliverOrderDto,
    userId?: string,
  ): Promise<{
    success: boolean;
    message: string;
    otpCode: string;
    expiresAt: Date;
    itemsToDeliver: Array<{
      itemId: string;
      itemName: string;
      quantity: number;
      unitPrice: number;
    }>;
  }> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Check if order can be delivered
      if (
        purchaseOrder.status !== PurchaseOrderStatus.received &&
        purchaseOrder.status !== PurchaseOrderStatus.partiallyReceived
      ) {
        throw new HttpException(
          'Order must be in received or partiallyReceived status to initiate delivery',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validate items and quantities
      const itemsToDeliver = [];

      for (const deliveryItem of deliverOrderDto.items) {
        const orderItem = purchaseOrder.items.find(
          (item) => item.itemId.toString() === deliveryItem.itemId,
        );

        if (!orderItem) {
          throw new HttpException(
            `Item with ID ${deliveryItem.itemId} not found in purchase order`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const quantityYetToDeliver = orderItem.quantity - orderItem.quantityDelivered;

        if (deliveryItem.quantity > quantityYetToDeliver) {
          throw new HttpException(
            `Delivery quantity (${deliveryItem.quantity}) cannot exceed ordered quantity pending delivery (${quantityYetToDeliver}) for item ${orderItem.name}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const totalPrice = deliveryItem.quantity * orderItem.unitPrice;

        itemsToDeliver.push({
          itemId: new Types.ObjectId(deliveryItem.itemId),
          itemName: orderItem.name,
          quantity: deliveryItem.quantity,
          unitPrice: orderItem.unitPrice,
          totalPrice,
        });
      }

      // Generate 6-digit OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

      // Update purchase order with delivery initiation
      await this.purchaseOrderModel.findByIdAndUpdate(purchaseOrderId, {
        deliveryNotes: deliverOrderDto.deliveryNotes,
        deliveryOtpCode: otpCode,
        deliveryOtpGeneratedAt: new Date(),
        deliveryOtpExpiresAt: expiresAt,
        deliveryItems: itemsToDeliver,
        // Save selected items for the receiver to see
        selectedDeliveryItems: itemsToDeliver,
        deliveryInitiatedAt: new Date(),
        deliveryInitiatedBy: new Types.ObjectId(userId),
        // Reset last delivery of items completed
        lastDeliveryOfItemsCompleted: false,
      });

      // Emit event for delivery initiation
      this.eventEmitter.emit('purchase-order-history', {
        entityId: new Types.ObjectId(purchaseOrderId),
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DELIVERY_INITIATED',
        metadata: {
          itemsCount: deliverOrderDto.items.length,
          totalItems: itemsToDeliver.reduce((sum, item) => sum + item.quantity, 0),
          deliveryNotes: deliverOrderDto.deliveryNotes,
        },
      });

      // Send notifications to requester and area director
      try {
        const notificationResult =
          await this.deliveryNotificationService.sendOtpGenerationNotification(
            purchaseOrderId,
            otpCode,
            userId,
          );

        this.logger.log(
          `Delivery notifications sent for order ${purchaseOrderId}: ${notificationResult.notificationsSent} notifications to ${notificationResult.recipients.length} recipients`,
        );
      } catch (notificationError) {
        this.logger.error('Error sending delivery notifications:', notificationError);
        // Don't throw error here, as the main operation should continue
      }

      this.logger.log(
        `Delivery initiated for order ${purchaseOrderId} by user ${userId}. OTP: ${otpCode}`,
      );

      return {
        success: true,
        message: 'Delivery initiated successfully. OTP code generated.',
        otpCode,
        expiresAt,
        itemsToDeliver,
      };
    } catch (e) {
      this.logger.error('Error initiating delivery:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async completeDelivery(
    purchaseOrderId: string,
    verifyOtpDeliveryDto: VerifyOtpDeliveryDto,
    userId?: string,
  ): Promise<{
    success: boolean;
    message: string;
    deliveredDate: Date;
    deliveredBy: string;
  }> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Check if delivery was initiated
      if (!purchaseOrder.deliveryOtpCode) {
        throw new HttpException(
          'Delivery has not been initiated. Please initiate delivery first.',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if OTP has expired
      if (purchaseOrder.deliveryOtpExpiresAt && new Date() > purchaseOrder.deliveryOtpExpiresAt) {
        throw new HttpException(
          'OTP code has expired. Please initiate delivery again.',
          HttpStatus.BAD_REQUEST,
        );
      }

      // ✅ Normalize OTP values before comparison
      const storedOtp = (purchaseOrder.deliveryOtpCode || '').toString().trim();
      const providedOtp = (verifyOtpDeliveryDto.otpCode || '').toString().trim();

      this.logger.debug(`Validating OTP → Stored: "${storedOtp}", Provided: "${providedOtp}"`);

      if (storedOtp !== providedOtp) {
        throw new HttpException('Invalid OTP code', HttpStatus.BAD_REQUEST);
      }

      const deliveredDate = new Date();

      const itemsUpdated = [];

      // validate item status and quantity
      for (const item of purchaseOrder.items) {
        const itemInDeliveryItems = purchaseOrder.deliveryItems.find(
          (deliveryItem) => deliveryItem.itemId.toString() === item.itemId.toString(),
        );

        if (itemInDeliveryItems) {
          // Calcular la nueva cantidad total entregada
          const newQuantityDelivered = item.quantityDelivered + itemInDeliveryItems.quantity;

          // Actualizar las cantidades
          item.quantityDelivered = newQuantityDelivered;
          // ⬅️ CORRECCIÓN: La cantidad pendiente es el total pedido menos el total entregado
          item.quantityPendingDelivery = item.quantity - newQuantityDelivered;

          // Determinar el estado basado en la cantidad total entregada vs cantidad pedida
          if (newQuantityDelivered >= item.quantity) {
            item.status = PurchaseOrderItemStatus.FULL_DELIVERED;
          } else if (newQuantityDelivered > 0) {
            item.status = PurchaseOrderItemStatus.PARTIAL_DELIVERED;
          }

          this.logger.debug(
            `Item ${item.itemId}: Delivered ${itemInDeliveryItems.quantity}, ` +
              `Total delivered: ${item.quantityDelivered}/${item.quantity}, ` +
              `Pending: ${item.quantityPendingDelivery}, Status: ${item.status}`,
          );
        }

        itemsUpdated.push(item);
      }

      // Check if all items are delivered
      const allItemsDelivered = itemsUpdated.filter(
        (item) => item.status !== PurchaseOrderItemStatus.FULL_DELIVERED,
      );

      let status = purchaseOrder.status;

      // If all items are delivered, set status to delivered
      if (allItemsDelivered.length === 0) {
        status = PurchaseOrderStatus.delivered;
      }

      // Update purchase order with delivery completion
      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            status: status,
            deliveredDate,
            deliveredBy: new Types.ObjectId(userId),
            deliveryNotes: verifyOtpDeliveryDto.finalNotes || purchaseOrder.deliveryNotes,
            deliveryObservations: verifyOtpDeliveryDto.deliveryObservations,
            deliveryEvidence: verifyOtpDeliveryDto.evidenceUrls || [],
            items: itemsUpdated,
            // clean deliveryItems
            deliveryItems: [],
            // Clear OTP data
            deliveryOtpCode: undefined,
            deliveryOtpGeneratedAt: undefined,
            deliveryOtpExpiresAt: undefined,
            lastDeliveryOfItemsCompleted: true,
          },
          { new: true },
        )
        .populate('deliveredBy', 'fullName')
        .lean();

      // Si todos los items estan en estado full-delivered, entonces el estado del purchase order es delivered
      const validIfeveryItemIsDelivered = updatedPurchaseOrder.items.every(
        (item) => item.status === PurchaseOrderItemStatus.FULL_DELIVERED,
      );

      if (validIfeveryItemIsDelivered) {
        await this.purchaseOrderModel.findByIdAndUpdate(purchaseOrderId, {
          status: PurchaseOrderStatus.delivered,
        });
      }

      // Emit event for delivery completion
      this.eventEmitter.emit('purchase-order-history', {
        entityId: updatedPurchaseOrder._id,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DELIVERY_COMPLETED',
        metadata: {
          deliveredDate,
          finalNotes: verifyOtpDeliveryDto.finalNotes,
        },
      });

      // Send notifications for delivery completion
      try {
        const notificationResult =
          await this.deliveryNotificationService.sendDeliveryCompletionNotification(
            purchaseOrderId,
            userId,
          );

        this.logger.log(
          `Delivery completion notifications sent for order ${purchaseOrderId}: ${notificationResult.notificationsSent} notifications to ${notificationResult.recipients.length} recipients`,
        );
      } catch (notificationError) {
        this.logger.error('Error sending delivery completion notifications:', notificationError);
        // Don't throw error here, as the main operation should continue
      }

      this.logger.log(
        `Delivery completed for order ${purchaseOrderId} by user ${userId} on ${deliveredDate}`,
      );

      this.eventEmitter.emit('notification-purchase-order-request-received', {
        purchaseOrderId: purchaseOrderId,
        userId: userId,
        typeReception: PurchaseOrderReceptionType.COMPLETED,
      });

      return {
        success: true,
        message: 'Order delivered successfully',
        deliveredDate: new Date(),
        deliveredBy: (updatedPurchaseOrder.deliveredBy as any)?.fullName || 'Unknown',
      };
    } catch (e) {
      this.logger.error('Error completing delivery:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async reject(
    purchaseOrder: PurchaseOrderDocument,
    cancelOrderDto: CancelOrderDto,
    userId: string,
  ): Promise<PurchaseOrder> {
    try {
      // Check if order can be canceled (not already delivered or cancelled)
      if (purchaseOrder.status === PurchaseOrderStatus.delivered) {
        throw new HttpException(
          'Cannot cancel an order that has already been delivered',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (purchaseOrder.status === PurchaseOrderStatus.cancelled) {
        throw new HttpException('Order is already cancelled', HttpStatus.BAD_REQUEST);
      }

      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrder._id,
          {
            status: PurchaseOrderStatus.cancelled,
            cancellationReason: cancelOrderDto.cancellationReason,
            additionalObservations: cancelOrderDto.additionalObservations,
            lastDeliveryOfItemsCompleted: true,
          },
          { new: true },
        )
        .populate('rescheduledBy', 'fullName')
        .lean();

      //   Emit event for order cancellation
      this.eventEmitter.emit('purchase-order-history', {
        entityId: updatedPurchaseOrder._id,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'ORDER_CANCELLED',
        metadata: {
          cancellationReason: cancelOrderDto.cancellationReason,
          additionalObservations: cancelOrderDto.additionalObservations,
        },
      });

      this.logger.log(
        `Purchase order ${purchaseOrder._id} cancelled by user ${userId}. Reason: ${cancelOrderDto.cancellationReason}`,
      );

      // Enviar correo electronico al proveedor
      this.eventEmitter.emit('email-cancellation-purchase-order', {
        purchaseOrderId: purchaseOrder._id.toString(),
        supplierId: purchaseOrder.selectedSupplierId.toString(),
        cancellationReason: cancelOrderDto.cancellationReason,
        additionalObservations: cancelOrderDto.additionalObservations,
      });

      return updatedPurchaseOrder;
    } catch (e) {
      this.logger.error('Error cancelling order:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async reschedule(
    purchaseOrderId: string,
    rescheduleDeliveryDto: RescheduleDeliveryDto,
    userId: string,
  ): Promise<PurchaseOrder> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId);

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Check if order can be rescheduled (not delivered or cancelled)
      if (purchaseOrder.status === PurchaseOrderStatus.delivered) {
        throw new HttpException(
          'Cannot reschedule an order that has already been delivered',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (purchaseOrder.status === PurchaseOrderStatus.cancelled) {
        throw new HttpException('Cannot reschedule a cancelled order', HttpStatus.BAD_REQUEST);
      }

      const newDeliveryDate = new Date(rescheduleDeliveryDto.newEstimatedDelivery);
      const currentDate = new Date();

      // Determine new status based on delivery date
      let newStatus = purchaseOrder.status;

      if (newDeliveryDate < currentDate) {
        // If new date is in the past, keep as delayed
        newStatus = PurchaseOrderStatus.delayed;
      } else {
        // If new date is in the future, mark as in process
        newStatus = PurchaseOrderStatus.gestioned;
      }

      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            estimatedDelivery: newDeliveryDate,
            status: newStatus,
            additionalObservations: rescheduleDeliveryDto.additionalObservations,
            rescheduledDate: new Date(),
            rescheduledBy: new Types.ObjectId(userId),
          },
          { new: true },
        )
        .populate('rescheduledBy', 'fullName')
        .lean();

      // Emit event for order rescheduling
      this.eventEmitter.emit('purchase-order-history', {
        entityId: updatedPurchaseOrder._id,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'ORDER_RESCHEDULED',
        metadata: {
          newEstimatedDelivery: newDeliveryDate,
          newStatus,
          additionalObservations: rescheduleDeliveryDto.additionalObservations,
        },
      });

      this.logger.log(
        `Purchase order ${purchaseOrderId} rescheduled by user ${userId}. New delivery date: ${newDeliveryDate}, New status: ${newStatus}`,
      );

      return updatedPurchaseOrder;
    } catch (e) {
      this.logger.error('Error rescheduling delivery:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async updateDeliveryObservations(
    purchaseOrderId: string,
    deliveryObservationsDto: DeliveryObservationsDto,
    userId: string,
  ): Promise<{
    success: boolean;
    message: string;
    deliveryObservations?: string;
    deliveryOtpCode?: string;
    evidenceUrls?: string[];
  }> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Check if delivery was initiated
      if (!purchaseOrder.deliveryOtpCode) {
        throw new HttpException(
          'Delivery has not been initiated. Please initiate delivery first.',
          HttpStatus.BAD_REQUEST,
        );
      }

      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

      // Update delivery observations and evidence
      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            deliveryObservations: deliveryObservationsDto.observations,
            deliveryEvidence: deliveryObservationsDto.evidenceUrls || [],
            deliveryOtpCode: otpCode,
            deliveryOtpGeneratedAt: new Date(),
            deliveryOtpExpiresAt: expiresAt,
            lastDeliveryOfItemsCompleted: true,
          },
          { new: true },
        )
        .lean();

      // Emit event for delivery observations update
      this.eventEmitter.emit('purchase-order-history', {
        entityId: new Types.ObjectId(purchaseOrderId),
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DELIVERY_OBSERVATIONS_UPDATED',
        metadata: {
          observations: deliveryObservationsDto.observations,
          evidenceCount: deliveryObservationsDto.evidenceUrls?.length || 0,
        },
      });

      this.logger.log(
        `Delivery observations updated for order ${purchaseOrderId} by user ${userId}`,
      );

      return {
        success: true,
        message: 'Delivery observations updated successfully',
        deliveryObservations: updatedPurchaseOrder.deliveryObservations,
        evidenceUrls: updatedPurchaseOrder.deliveryEvidence,
        deliveryOtpCode: otpCode,
      };
    } catch (e) {
      this.logger.error('Error updating delivery observations:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
