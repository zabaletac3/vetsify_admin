import { ApiProperty } from '@nestjs/swagger';
import { NotificationCategory, NotificationType } from '@shared/enum/notification.enum';
import { Types } from 'mongoose';

export class AlertMetricsPurchaseRequestNotificationsDto {
  @ApiProperty({ type: Number, example: 0, default: 0, description: 'Total delayed' })
  totalDelayed: number;

  @ApiProperty({ type: Number, example: 0, default: 0, description: 'Total high priority' })
  TotalHighPriority: number;

  @ApiProperty({ type: Number, example: 0, default: 0, description: 'Total medium priority' })
  TotalMediumPriority: number;

  @ApiProperty({ type: Number, example: 0, default: 0, description: 'Total rejected' })
  TotalRejected: number;
}

export class HistoryMetricsPurchaseRequestNotificationsDto {
  @ApiProperty({ type: String, example: new Types.ObjectId(), description: 'Object id' })
  notificationId: string;

  @ApiProperty({ type: Date, example: new Date(), description: 'Date' })
  date: Date;

  @ApiProperty({ type: Boolean, example: true, description: 'Is read' })
  isRead: boolean;

  @ApiProperty({ type: Boolean, example: true, description: 'Is to touch' })
  toTouch: boolean;

  @ApiProperty({ type: Boolean, example: true, description: 'Status touch' })
  statusTouch: boolean;

  @ApiProperty({ type: String, example: 'Monday', description: 'Day of the week' })
  dayOfWeek: string;

  @ApiProperty({ type: String, example: 'title', description: 'Title of alert' })
  title: string;

  @ApiProperty({ type: String, example: 'description', description: 'Description of alert' })
  description: string;

  @ApiProperty({ type: Number, example: 0, description: 'Time elapsed in seconds' })
  timeElapsed: number;

  @ApiProperty({
    type: NotificationCategory,
    enum: NotificationCategory,
    example: NotificationCategory.PURCHASE_REQUEST,
    description: 'Category of alert',
  })
  category: NotificationCategory;
}

export class RequestDashboardNotificationsMetricsDto {
  @ApiProperty({
    type: AlertMetricsPurchaseRequestNotificationsDto,
    description: 'Alert metrics',
  })
  alertMetrics: AlertMetricsPurchaseRequestNotificationsDto;

  @ApiProperty({
    type: [HistoryMetricsPurchaseRequestNotificationsDto],
    description: 'History metrics',
  })
  historyMetrics: HistoryMetricsPurchaseRequestNotificationsDto[];

  @ApiProperty({ type: Number, example: 0, description: 'Total notifications' })
  totalNotifications: number;

  @ApiProperty({ type: Number, example: 0, description: 'Total unread notifications' })
  totalPagesNotifications: number;
}
