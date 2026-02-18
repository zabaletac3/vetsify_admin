import { OmitType } from '@nestjs/swagger';
import { CreateNotificationDto } from '@shared/dtos/notifications/notifications.dto';

export class BaseNotificationDto extends OmitType(CreateNotificationDto, ['userId']) {}
