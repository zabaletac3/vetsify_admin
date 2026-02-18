import {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from '@shared/enum/notification.enum';
import * as Joi from 'joi';

export const createNotificationValidationSchema = Joi.object({
  userId: Joi.string().required(),
  type: Joi.string()
    .allow(...Object.values(NotificationType))
    .required(),
  title: Joi.string().optional().allow(''),
  message: Joi.string().required(),
  payload: Joi.string().required(),
  priority: Joi.string()
    .allow(...Object.values(NotificationPriority))
    .required(),
  category: Joi.string()
    .allow(...Object.values(NotificationCategory))
    .required(),
  requiredAction: Joi.boolean().optional(),
});
