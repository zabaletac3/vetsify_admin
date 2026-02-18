import * as Joi from 'joi';

export const suscribeNotificationValidationSchema = Joi.object({
  userId: Joi.string().required(),
});
