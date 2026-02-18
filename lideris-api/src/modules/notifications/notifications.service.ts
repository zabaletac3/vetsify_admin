import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  CreateNotificationDto,
  NotificationFilterAndPaginationDto,
} from '@shared/dtos/notifications/notifications.dto';
import { Notification, NotificationDocument } from '@shared/schemas/notification.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import { Server } from 'socket.io';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from '@shared/enum/notification.enum';
import {
  AlertMetricsPurchaseRequestNotificationsDto,
  HistoryMetricsPurchaseRequestNotificationsDto,
  RequestDashboardNotificationsMetricsDto,
} from '@shared/dtos/notifications/purchase-request/request-dashboard-notifications-metrics.dto';
import { INotificationTouchPayload } from '@shared/interfaces/interface-schemas/notification.interface';

import { UsersService } from '../users/users.service';

import { createNotificationValidationSchema } from './joiValidation';

@Injectable()
export class NotificationsService {
  // SOCKET CLIENT
  public socket: Server = null;
  logger = new Logger(NotificationsService.name);
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly userService: UsersService,
  ) {}

  /**
   * Creates a new notification and emits a socket event to the user
   * @param createNotificationDto - The notification data to create
   * @returns The created notification
   * @throws HttpException if validation fails or creation error occurs
   */
  async create(createNotificationDto: CreateNotificationDto) {
    try {
      const { error } = createNotificationValidationSchema.validate(createNotificationDto);

      if (error) {
        throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
      }

      const notification = await this.notificationModel.create(createNotificationDto);
      const totalNotifications = await this.notificationModel.countDocuments({
        userId: createNotificationDto?.userId,
        read: false,
      });

      console.log('notification', notification);

      this.socket.to(`${createNotificationDto?.userId}`).emit('newNotification', {
        notification,
        totalNotifications,
      });

      return notification;
    } catch (e) {
      this.logger.error(e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Sends an OTP to all sockets that are in the order room.
   *
   * @param orderId   Identificador de la orden (puede ser serial, UUID…)
   * @param otp       Código OTP generado
   * @param ttlSec    Tiempo de vida del OTP en segundos (opcional)
   */
  public emitOtpForOrder(orderId: string, otp: string, ttlSec?: number) {
    console.log('Arrive here');
    const payload = {
      otp,
      orderId,
      expiresAt: ttlSec ? Date.now() + ttlSec * 1000 : undefined,
    };

    // La room se llama “order:<orderId>”
    this.socket.to(`order:${orderId}`).emit('otp:generated', payload);
    this.logger.log(`✅ OTP enviado a la sala de la orden ${orderId}: ${otp}`);
  }

  /**
   * Creates a touch to a notification
   * @param notificationId - The ID of the notification to add a touch to
   * @returns The updated notification
   * @throws HttpException if update error occurs
   */
  async createTouchToNotification(notificationId: string, userId: string) {
    try {
      if (!notificationId) {
        throw new HttpException('Notification ID is required', HttpStatus.BAD_REQUEST);
      }

      const [notification, user] = await Promise.all([
        this.notificationModel
          .findById(notificationId)
          .lean<Notification & { payload: INotificationTouchPayload }>()
          .then((notification) => {
            if (notification && notification.payload) {
              return {
                ...notification,
                payload: JSON.parse(notification.payload) as INotificationTouchPayload,
              };
            }

            return notification;
          }),
        this.userService.findUserById(userId),
      ]);

      if (!notification) {
        throw new HttpException('Notification not found', HttpStatus.NOT_FOUND);
      }

      if (
        !notification.canTouch ||
        !this.shouldTouchNotification(notification as unknown as Notification)
      ) {
        throw new HttpException('Notification cannot be touched', HttpStatus.BAD_REQUEST);
      }

      const newNotification: CreateNotificationDto = {
        userId: notification.payload.userDestination,
        type: NotificationType.TOUCH,
        title: 'New touch received',
        message: '',
        payload: JSON.stringify(notification.payload),
        priority: NotificationPriority.HIGH,
        category: notification.category,
        requiredAction: true,
      };

      if (notification.category === NotificationCategory.PURCHASE_ORDER) {
        newNotification.message = `User ${user.fullName} has sent you a touch for order #${notification.payload.serial}.`;
      }
      if (notification.category === NotificationCategory.PRE_PURCHASE_ORDER) {
        newNotification.message = `User ${user.fullName} has sent you a touch for pre-order #${notification.payload.serial}.`;
      }

      const notificationCreated = await this.create(newNotification);

      if (notificationCreated) {
        await this.notificationModel.findByIdAndUpdate(
          notificationId,
          {
            lastTouchAt: new Date(),
          },
          { new: true },
        );
      }

      return notificationCreated;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Counts unread notifications for a specific user
   * @param userId - The ID of the user
   * @returns Number of unread notifications
   * @throws HttpException if counting error occurs
   */
  async countUnreadNotifications(userId: string) {
    try {
      const notifications = await this.notificationModel.countDocuments({ userId, read: false });

      return notifications;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves unread notifications for a specific user
   * @param userId - The ID of the user
   * @returns Array of unread notifications
   * @throws HttpException if retrieval error occurs
   */
  async getUnreadNotifications(userId: string) {
    try {
      const notifications = await this.notificationModel.find({ userId, read: false });

      return notifications;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves purchase request notifications metrics
   * @param notificationFilterAndPaginationDto - Filter and pagination parameters
   * @returns Purchase request notifications metrics
   * @throws HttpException if retrieval error occurs
   */
  async getPurchaseRequestNotificationsMetrics(
    notificationFilterAndPaginationDto: NotificationFilterAndPaginationDto,
    userId: string,
  ) {
    try {
      const {
        skip = 0,
        limit = 10,
        read,
        type,
        category,
        priority,
        search,
      } = notificationFilterAndPaginationDto;

      // Base filter for common category criteria
      const categoryFilter = {
        $in: [
          NotificationCategory.PURCHASE_REQUEST,
          NotificationCategory.PRE_PURCHASE_ORDER,
          NotificationCategory.QUOTATION,
          NotificationCategory.PURCHASE_ORDER,
        ],
      };

      // Metrics filter - simple filter without search/pagination parameters
      const metricsFilter: FilterQuery<NotificationDocument> = {
        userId: new Types.ObjectId(userId),
        category: categoryFilter,
      };

      // History filter - extends metrics filter with additional filters
      const historyFilter: FilterQuery<NotificationDocument> = {
        userId: new Types.ObjectId(userId),
        category: categoryFilter,
      };

      // Apply search filter if provided
      if (search) {
        historyFilter.$or = [
          { title: { $regex: search, $options: 'i' } },
          { message: { $regex: search, $options: 'i' } },
        ];
      }

      // Apply optional filters
      if (read !== undefined) historyFilter.read = read;
      if (type) historyFilter.type = type;
      if (category) historyFilter.category = category;
      if (priority) historyFilter.priority = priority;

      // Execute parallel queries
      const [allNotifications, paginatedNotifications, totalCount] = await Promise.all([
        // For metrics - get minimal fields needed
        this.notificationModel.find(metricsFilter, { type: 1, priority: 1 }),
        // For history - with pagination and sorting
        this.notificationModel.find(historyFilter).sort({ createdAt: -1 }).limit(limit).skip(skip),
        // Count for pagination
        this.notificationModel.countDocuments(historyFilter),
      ]);

      // Calculate pagination info
      const paginatedHistory = paginateDataUtil(paginatedNotifications, totalCount, {
        skip,
        limit,
      });

      // Build result
      const result = new RequestDashboardNotificationsMetricsDto();

      result.alertMetrics = this.buildAlertDashboardPurchaseRequestMetrics(allNotifications);
      result.historyMetrics =
        this.buildAlertDashboardPurchaseRequestHistory(paginatedNotifications);
      result.totalNotifications = paginatedHistory.total;
      result.totalPagesNotifications = paginatedHistory.totalPages;

      return result;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves all notifications for a user with pagination
   * @param requestUser - The user requesting their notifications
   * @param paginationDto - Pagination parameters (skip, limit)
   * @returns Object containing notifications array and total count
   * @throws HttpException if retrieval error occurs
   */
  async findAllNotifications(
    requestUser: IUserDataJWT,
    notificationFilterAndPaginationDto: NotificationFilterAndPaginationDto,
  ) {
    try {
      const { skip = 0, limit = 10 } = notificationFilterAndPaginationDto;

      const filter: FilterQuery<NotificationDocument> = {
        userId: new Types.ObjectId(requestUser?._id || requestUser?.sub),
      };

      if (notificationFilterAndPaginationDto?.read === true) {
        filter.read = true;
      }

      if (notificationFilterAndPaginationDto?.read === false) {
        filter.read = false;
      }

      if (notificationFilterAndPaginationDto?.type) {
        filter.type = notificationFilterAndPaginationDto?.type as NotificationType;
      }

      if (notificationFilterAndPaginationDto?.category) {
        filter.category = notificationFilterAndPaginationDto?.category as NotificationCategory;
      }

      if (notificationFilterAndPaginationDto?.priority) {
        filter.priority = notificationFilterAndPaginationDto?.priority as NotificationPriority;
      }

      const [notifications, total, totalUnread, totalRead] = await Promise.all([
        this.notificationModel
          .find(filter)
          .populate({
            path: 'userId',
            model: User.name,
            select: 'fullName email ',
          })
          .sort({ createdAt: -1 })
          .select('-__v')
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        this.notificationModel.countDocuments({
          userId: new Types.ObjectId(requestUser?._id),
        }),
        this.notificationModel.countDocuments({
          userId: new Types.ObjectId(requestUser?._id),
          read: false,
        }),
        this.notificationModel.countDocuments({
          userId: new Types.ObjectId(requestUser?._id),
          read: true,
        }),
      ]);

      return {
        result: paginateDataUtil(notifications, total, notificationFilterAndPaginationDto),
        totalUnread,
        totalRead,
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Marks all notifications as read for a specific user
   * @param requestUser - The user whose notifications should be marked as read
   * @returns Success message
   * @throws HttpException if update error occurs
   */
  async markAsRead(requestUser: IUserDataJWT) {
    try {
      await this.notificationModel.updateMany(
        { userId: new Types.ObjectId(requestUser?.id), read: false },
        { read: true },
      );

      return { message: 'Notifications marked as read' };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Marks a specific notification as read
   * @param notificationId - The ID of the notification to mark as read
   * @param requestUser - The user making the request
   * @returns The updated notification
   * @throws HttpException if update error occurs
   */
  async markAsReadNotificationById(notificationId: string, requestUser: IUserDataJWT) {
    try {
      return await this.notificationModel.findOneAndUpdate(
        {
          _id: notificationId,
          userId: new Types.ObjectId(requestUser?._id),
        },
        {
          read: true,
        },
        {
          new: true,
        },
      );
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private buildAlertDashboardPurchaseRequestMetrics(
    notifications: NotificationDocument[],
  ): AlertMetricsPurchaseRequestNotificationsDto {
    try {
      // Single iteration instead of multiple filters
      const metrics = notifications.reduce(
        (acc, notification) => {
          if (notification.type === NotificationType.DELAYED) acc.totalDelayed++;
          if (notification.type === NotificationType.REJECTED) acc.TotalRejected++;
          if (notification.priority === NotificationPriority.HIGH) acc.TotalHighPriority++;
          if (notification.priority === NotificationPriority.MEDIUM) acc.TotalMediumPriority++;

          return acc;
        },
        {
          totalDelayed: 0,
          TotalHighPriority: 0,
          TotalMediumPriority: 0,
          TotalRejected: 0,
        },
      );

      return metrics;
    } catch (error) {
      this.logger.error('Error building alert metrics:', error);

      return {
        totalDelayed: 0,
        TotalHighPriority: 0,
        TotalMediumPriority: 0,
        TotalRejected: 0,
      };
    }
  }

  private buildAlertDashboardPurchaseRequestHistory(
    notifications: NotificationDocument[],
  ): HistoryMetricsPurchaseRequestNotificationsDto[] {
    try {
      const currentTime = new Date().getTime();

      return notifications.map((notification) => {
        const createdAt = notification.createdAt;
        const lastTouchTime = notification.lastTouchAt?.getTime() || 0;
        const hoursDifference = (currentTime - lastTouchTime) / (1000 * 60 * 60);

        return {
          notificationId: notification._id.toString(),
          date: createdAt,
          isRead: notification.read,
          toTouch: notification.canTouch,
          statusTouch: notification.canTouch && (!notification.lastTouchAt || hoursDifference >= 8),
          dayOfWeek: createdAt.toLocaleDateString('en-US', { weekday: 'long' }),
          title: notification.title,
          description: notification.message,
          timeElapsed: (currentTime - createdAt.getTime()) / 1000,
          category: notification.category as NotificationCategory,
        };
      });
    } catch (error) {
      this.logger.error('Error building history metrics:', error);

      return [];
    }
  }

  private shouldTouchNotification(notification: Notification): boolean {
    if (!notification.canTouch) {
      return false;
    }

    if (!notification.lastTouchAt) {
      return true;
    }

    const currentTime = new Date().getTime();
    const lastTouchTime = notification.lastTouchAt.getTime();
    const hoursDifference = (currentTime - lastTouchTime) / (1000 * 60 * 60);

    return hoursDifference >= 8;
  }
}
