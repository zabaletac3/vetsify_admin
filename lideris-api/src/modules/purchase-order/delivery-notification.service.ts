import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User } from '@shared/schemas/user.schema';
import { Area } from '@shared/schemas/area.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { Position } from '@shared/schemas/position.schema';
import { PurchaseOrder } from '@shared/schemas/purchase-order.schema';
import {
  NotificationType,
  NotificationCategory,
  NotificationPriority,
} from '@shared/enum/notification.enum';

import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class DeliveryNotificationService {
  private readonly logger = new Logger(DeliveryNotificationService.name);

  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
    @InjectModel(Area.name)
    private areaModel: Model<Area>,
    @InjectModel(Department.name)
    private departmentModel: Model<Department>,
    @InjectModel(Position.name)
    private positionModel: Model<Position>,
    @InjectModel(PurchaseOrder.name)
    private purchaseOrderModel: Model<PurchaseOrder>,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Sends OTP generation notification to requester and area director
   * @param purchaseOrderId - Purchase order ID
   * @param otpCode - Generated OTP code
   * @param generatedBy - User who generated the OTP
   * @returns Promise with notification results
   */
  async sendOtpGenerationNotification(
    purchaseOrderId: string,
    otpCode: string,
    generatedBy: string,
  ): Promise<{
    success: boolean;
    notificationsSent: number;
    recipients: string[];
  }> {
    try {
      //TODO: Tipar para obtener el nombre del area
      // Get purchase order with populated data
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('requestBy', 'fullName email')
        .populate('areaId', 'name departmentId')
        .populate('responsibleDepartment', 'name')
        .lean();

      if (!purchaseOrder) {
        throw new Error(`Purchase order with ID ${purchaseOrderId} not found`);
      }

      const recipients: string[] = [];
      const notificationPromises = [];

      // 1. Send notification to requester
      if (purchaseOrder.requestBy) {
        const requesterId = purchaseOrder.requestBy._id.toString();

        recipients.push(requesterId);

        const requesterNotification = this.notificationsService.create({
          userId: requesterId,
          type: NotificationType.GENERATED,
          title: 'Your delivery must be validated.',
          message: `To complete the delivery of the purchase order #${purchaseOrder.serial || purchaseOrderId}, you need to generate a validation OTP in the system. Deliver it to the delivery responsible to confirm the reception.`,
          payload: JSON.stringify({
            purchaseOrderId,
            otpCode,
            orderSerial: purchaseOrder.serial,
            generatedBy,
            action: 'receive_purchase',
          }),
          priority: NotificationPriority.HIGH,
          category: NotificationCategory.DELIVERY,
          requiredAction: true,
        });

        notificationPromises.push(requesterNotification);
      }

      // 2. Send notification to area director
      if (purchaseOrder.areaId) {
        const areaDirectors = await this.findAreaDirectors(
          purchaseOrder.areaId._id.toString(),
          purchaseOrder.companyId.toString(),
        );

        for (const director of areaDirectors) {
          const directorId = director._id.toString();

          recipients.push(directorId);

          const directorNotification = this.notificationsService.create({
            userId: directorId,
            type: NotificationType.GENERATED,
            title: 'Delivery pending validation',
            //TODO: Agregar el nombre del area
            message: `The purchase order #${purchaseOrder.serial || purchaseOrderId} of the area ${purchaseOrder.areaId /* .name */} requires delivery validation. The requester must generate an OTP code to complete the process.`,
            payload: JSON.stringify({
              purchaseOrderId,
              orderSerial: purchaseOrder.serial,
              // areaName: purchaseOrder.areaId.name,
              requesterName: (purchaseOrder.requestBy as any)?.fullName,
              generatedBy,
              action: 'monitor_delivery',
            }),
            priority: NotificationPriority.MEDIUM,
            category: NotificationCategory.DELIVERY,
            requiredAction: false,
          });

          notificationPromises.push(directorNotification);
        }
      }

      // 3. Send notification to department head if different from area
      if (purchaseOrder.responsibleDepartment && purchaseOrder.areaId) {
        const departmentId = purchaseOrder.responsibleDepartment._id.toString();
        const areaId = purchaseOrder.areaId._id.toString();

        // Only send if department is different from area's department
        if (departmentId !== areaId) {
          const departmentHeads = await this.findDepartmentHeads(
            departmentId,
            purchaseOrder.companyId.toString(),
          );

          for (const head of departmentHeads) {
            const headId = head._id.toString();

            recipients.push(headId);

            const headNotification = this.notificationsService.create({
              userId: headId,
              type: NotificationType.GENERATED,
              title: 'Delivery pending validation',
              //TODO: Agregar el nombre del area y departamento
              message: `The purchase order #${purchaseOrder.serial || purchaseOrderId} of the department ${purchaseOrder.responsibleDepartment /* .name */} requires delivery validation.`,
              payload: JSON.stringify({
                purchaseOrderId,
                orderSerial: purchaseOrder.serial,
                // departmentName: purchaseOrder.responsibleDepartment.name,
                requesterName: (purchaseOrder.requestBy as any)?.fullName,
                generatedBy,
                action: 'monitor_delivery',
              }),
              priority: NotificationPriority.MEDIUM,
              category: NotificationCategory.DELIVERY,
              requiredAction: false,
            });

            notificationPromises.push(headNotification);
          }
        }
      }

      // Send all notifications
      await Promise.all(notificationPromises);

      this.logger.log(
        `OTP generation notifications sent for order ${purchaseOrderId} to ${recipients.length} recipients`,
      );

      return {
        success: true,
        notificationsSent: notificationPromises.length,
        recipients: [...new Set(recipients)], // Remove duplicates
      };
    } catch (error) {
      this.logger.error('Error sending OTP generation notifications:', error);
      throw error;
    }
  }

  /**
   * Sends delivery completion notification
   * @param purchaseOrderId - Purchase order ID
   * @param deliveredBy - User who completed the delivery
   * @returns Promise with notification results
   */
  async sendDeliveryCompletionNotification(
    purchaseOrderId: string,
    deliveredBy: string,
  ): Promise<{
    success: boolean;
    notificationsSent: number;
    recipients: string[];
  }> {
    try {
      // Get purchase order with populated data
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('requestBy', 'fullName email')
        .populate('areaId', 'name departmentId')
        .populate('responsibleDepartment', 'name')
        .populate('deliveredBy', 'fullName')
        .lean();

      if (!purchaseOrder) {
        throw new Error(`Purchase order with ID ${purchaseOrderId} not found`);
      }

      const recipients: string[] = [];
      const notificationPromises = [];

      // TODO: Se maneja desde el evento notification-purchase-order-request-received
      // 1. Send notification to requester
      /*if (purchaseOrder.requestBy) {
        const requesterId = purchaseOrder.requestBy._id.toString();

        recipients.push(requesterId);

        const requesterNotification = this.notificationsService.create({
          userId: requesterId,
          type: NotificationType.ACCEPTED,
          title: 'Delivery completed',
          message: `The purchase order #${purchaseOrder.serial || purchaseOrderId} was delivered successfully by ${(purchaseOrder.deliveredBy as any)?.fullName || 'the responsible'}.`,
          payload: JSON.stringify({
            purchaseOrderId,
            orderSerial: purchaseOrder.serial,
            deliveredBy: (purchaseOrder.deliveredBy as any)?.fullName,
            deliveredDate: purchaseOrder.deliveredDate,
            action: 'view_order',
          }),
          priority: NotificationPriority.MEDIUM,
          category: NotificationCategory.DELIVERY,
          requiredAction: false,
        });

        notificationPromises.push(requesterNotification);
      }*/

      // 2. Send notification to area director
      if (purchaseOrder.areaId) {
        const areaDirectors = await this.findAreaDirectors(
          purchaseOrder.areaId._id.toString(),
          purchaseOrder.companyId.toString(),
        );

        for (const director of areaDirectors) {
          const directorId = director._id.toString();

          recipients.push(directorId);

          const directorNotification = this.notificationsService.create({
            userId: directorId,
            type: NotificationType.ACCEPTED,
            title: 'Delivery completed',
            //TODO: Agregar el nombre del area
            message: `The purchase order #${purchaseOrder.serial || purchaseOrderId} of the area ${purchaseOrder.areaId /* .name */} was delivered successfully.`,
            payload: JSON.stringify({
              purchaseOrderId,
              orderSerial: purchaseOrder.serial,
              // areaName: purchaseOrder.areaId.name,
              deliveredBy: (purchaseOrder.deliveredBy as any)?.fullName,
              deliveredDate: purchaseOrder.deliveredDate,
              action: 'view_order',
            }),
            priority: NotificationPriority.LOW,
            category: NotificationCategory.DELIVERY,
            requiredAction: false,
          });

          notificationPromises.push(directorNotification);
        }
      }

      // Send all notifications
      await Promise.all(notificationPromises);

      this.logger.log(
        `Delivery completion notifications sent for order ${purchaseOrderId} to ${recipients.length} recipients`,
      );

      return {
        success: true,
        notificationsSent: notificationPromises.length,
        recipients: [...new Set(recipients)], // Remove duplicates
      };
    } catch (error) {
      this.logger.error('Error sending delivery completion notifications:', error);
      throw error;
    }
  }

  /**
   * Finds area directors based on area ID and company ID
   * @param areaId - Area ID
   * @param companyId - Company ID
   * @returns Promise with area directors
   */
  private async findAreaDirectors(areaId: string, companyId: string): Promise<any[]> {
    try {
      // Find users with positions in the area that have director-like roles
      const directors = await this.userModel
        .find({
          companies: new Types.ObjectId(companyId),
          isActive: true,
          position: {
            $elemMatch: {
              $expr: {
                $and: [
                  { $eq: ['$areaId', new Types.ObjectId(areaId)] },
                  { $eq: ['$companyId', new Types.ObjectId(companyId)] },
                ],
              },
            },
          },
        })
        .populate({
          path: 'position',
          model: Position.name,
          match: {
            areaId: new Types.ObjectId(areaId),
            companyId: new Types.ObjectId(companyId),
          },
          select: 'name description',
        })
        .select('fullName email position')
        .lean();

      // Filter users with director-like positions
      return directors.filter((user) => {
        if (!user.position || user.position.length === 0) return false;

        return user.position.some((pos: any) => {
          const positionName = pos.name?.toLowerCase() || '';

          return (
            positionName.includes('director') ||
            positionName.includes('jefe') ||
            positionName.includes('head') ||
            positionName.includes('manager') ||
            positionName.includes('coordinador') ||
            positionName.includes('supervisor')
          );
        });
      });
    } catch (error) {
      this.logger.error('Error finding area directors:', error);

      return [];
    }
  }

  /**
   * Finds department heads based on department ID and company ID
   * @param departmentId - Department ID
   * @param companyId - Company ID
   * @returns Promise with department heads
   */
  private async findDepartmentHeads(departmentId: string, companyId: string): Promise<any[]> {
    try {
      // Find users with positions in the department that have head-like roles
      const heads = await this.userModel
        .find({
          companies: new Types.ObjectId(companyId),
          isActive: true,
          position: {
            $elemMatch: {
              $expr: {
                $and: [
                  { $eq: ['$departmentId', new Types.ObjectId(departmentId)] },
                  { $eq: ['$companyId', new Types.ObjectId(companyId)] },
                ],
              },
            },
          },
        })
        .populate({
          path: 'position',
          model: Position.name,
          match: {
            departmentId: new Types.ObjectId(departmentId),
            companyId: new Types.ObjectId(companyId),
          },
          select: 'name description',
        })
        .select('fullName email position')
        .lean();

      // Filter users with head-like positions
      return heads.filter((user) => {
        if (!user.position || user.position.length === 0) return false;

        return user.position.some((pos: any) => {
          const positionName = pos.name?.toLowerCase() || '';

          return (
            positionName.includes('director') ||
            positionName.includes('jefe') ||
            positionName.includes('head') ||
            positionName.includes('manager') ||
            positionName.includes('coordinador') ||
            positionName.includes('supervisor')
          );
        });
      });
    } catch (error) {
      this.logger.error('Error finding department heads:', error);

      return [];
    }
  }
}
