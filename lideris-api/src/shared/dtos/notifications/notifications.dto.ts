import { ApiProperty } from '@nestjs/swagger';
import {
  NotificationType,
  NotificationPriority,
  NotificationCategory,
} from '@shared/enum/notification.enum';

import PaginationDto from '../pagination.dto';

export class CreateNotificationDto {
  @ApiProperty({ type: String, required: true })
  userId: string;

  @ApiProperty({
    type: String,
    enum: NotificationType,
    example: NotificationType.NEW,
    required: true,
  })
  type: string;

  @ApiProperty({ type: String, required: true })
  title: string;

  @ApiProperty({ type: String, required: true })
  message: string;

  @ApiProperty({ type: String, required: true })
  payload: string;

  @ApiProperty({
    type: String,
    enum: NotificationPriority,
    example: NotificationPriority.LOW,
    required: true,
  })
  priority: string;

  @ApiProperty({
    type: String,
    enum: NotificationCategory,
    example: NotificationCategory.USER,
    required: true,
  })
  category: string;

  @ApiProperty({ type: Boolean, required: false })
  requiredAction?: boolean;

  // private properties
  read?: boolean;
}

export class NotificationFilterAndPaginationDto extends PaginationDto {
  @ApiProperty({ type: Boolean, required: false })
  read?: boolean;

  @ApiProperty({ type: String, required: false })
  type?: string;

  @ApiProperty({ type: String, required: false })
  category?: string;

  @ApiProperty({ type: String, required: false })
  priority?: string;

  @ApiProperty({ type: String, required: false })
  search?: string;
}
