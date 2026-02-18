import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

import { BaseNotificationDto } from './base-notificaction.dto';

export class PurchaseNotificationDto {
  @ApiProperty({ type: BaseNotificationDto, required: true })
  baseNotification: BaseNotificationDto;

  @ApiProperty({ type: [Types.ObjectId], required: true })
  users: Types.ObjectId[];
}
