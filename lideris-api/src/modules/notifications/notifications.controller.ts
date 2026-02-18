import { Body, Controller, Get, Param, Patch, Post, Query, Req, Version } from '@nestjs/common';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { Notification } from '@shared/schemas/notification.schema';
import {
  CreateNotificationDto,
  NotificationFilterAndPaginationDto,
} from '@shared/dtos/notifications/notifications.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { RequestDashboardNotificationsMetricsDto } from '@shared/dtos/notifications/purchase-request/request-dashboard-notifications-metrics.dto';

import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
@ApiTags('Notifications Management')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @Version('1')
  @ApiOperation({ summary: 'Create a new notification' })
  @ApiResponse({
    status: 201,
    description: 'The notification has been successfully created',
    type: Notification,
  })
  @ApiOkResponse({ type: Notification })
  async create(@Body() createNotificactionDto: CreateNotificationDto) {
    return await this.notificationsService.create(createNotificactionDto);
  }

  @Post('touch/:notificationId')
  @Version('1')
  @ApiOperation({ summary: 'Create a new notification' })
  @ApiResponse({
    status: 201,
    description: 'The notification has been successfully created',
    type: Notification,
  })
  @ApiOkResponse({ type: Notification })
  async createTouch(
    @Req() req: AuthenticatedRequest,
    @Param('notificationId') notificationId: string,
  ) {
    return await this.notificationsService.createTouchToNotification(
      notificationId,
      req?.user?._id,
    );
  }

  @Get('all')
  @Version('1')
  @ApiOperation({ summary: 'Get all notifications with pagination' })
  @ApiPaginatedResponse(Notification)
  async findAllNotifications(
    @Req() req: AuthenticatedRequest,
    @Query() notificationFilterAndPaginationDto: NotificationFilterAndPaginationDto,
  ) {
    return this.notificationsService.findAllNotifications(
      req?.user,
      notificationFilterAndPaginationDto,
    );
  }

  @Get('mark-as-read')
  @Version('1')
  @ApiOperation({ summary: 'Mark all notifications as read for the current user' })
  @ApiResponse({
    status: 200,
    description: 'All notifications have been marked as read',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
      },
    },
  })
  async markAsRead(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.markAsRead(req?.user);
  }

  @Get('unread-count')
  @Version('1')
  @ApiOperation({ summary: 'Get count of unread notifications' })
  @ApiResponse({
    status: 200,
    description: 'Returns the number of unread notifications',
    type: Number,
  })
  @ApiOkResponse({ type: Number })
  async unreadCount(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.countUnreadNotifications(req?.user?.id);
  }

  @Patch('mark-as-read/:notificationId')
  @Version('1')
  @ApiOperation({ summary: 'Mark a specific notification as read' })
  @ApiParam({
    name: 'notificationId',
    description: 'ID of the notification to mark as read',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'The notification has been marked as read',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
      },
    },
  })
  @ApiOkResponse({ type: Number })
  async markAsReadNotificationById(
    @Param('notificationId') notificationId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.notificationsService.markAsReadNotificationById(notificationId, req?.user);
  }

  @Get('purchase-request-notifications-metrics')
  @Version('1')
  @ApiOperation({ summary: 'Get all notifications with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Purchase request notifications metrics retrieved successfully',
    type: RequestDashboardNotificationsMetricsDto,
  })
  async getPurchaseRequestNotificationsMetrics(
    @Req() req: AuthenticatedRequest,
    @Query() notificationFilterAndPaginationDto: NotificationFilterAndPaginationDto,
  ) {
    return this.notificationsService.getPurchaseRequestNotificationsMetrics(
      notificationFilterAndPaginationDto,
      req?.user?._id,
    );
  }
}
