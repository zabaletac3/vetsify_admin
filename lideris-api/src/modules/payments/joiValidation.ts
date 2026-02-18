import * as Joi from 'joi';
import { Currency } from '@shared/enum/generic.enum';
import { PaymentMethod, PaymentSources, PaymentStatus } from '@shared/enum/payment.enum';

export const createPaymentSchema = Joi.object({
  purchaseOrderId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  company: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  amount: Joi.number().min(0).required(),
  taxes: Joi.number().min(0).required(),
  currency: Joi.string()
    .valid(...Object.values(Currency))
    .default(Currency.COP)
    .required(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PaymentMethod))
    .default(PaymentMethod.BANK_TRANSFER)
    .required(),
  paymentSource: Joi.string()
    .valid(...Object.values(PaymentSources))
    .required(),
  paymentReference: Joi.string().required(),
  paymentDate: Joi.date().required(),
  paymentStatus: Joi.string()
    .valid(...Object.values(PaymentStatus))
    .default(PaymentStatus.PENDING)
    .required(),
  notes: Joi.string().optional(),
  isVerified: Joi.boolean().optional(),
  verifiedBy: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  reportedBy: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
});

export const updatePaymentSchema = Joi.object({
  purchaseOrderId: Joi.string().regex(/^[0-9a-fA-F]{24}$/),
  company: Joi.string().regex(/^[0-9a-fA-F]{24}$/),
  amount: Joi.number().min(0),
  taxes: Joi.number().min(0),
  currency: Joi.string().valid(...Object.values(Currency)),
  paymentMethod: Joi.string().valid(...Object.values(PaymentMethod)),
  paymentSource: Joi.string().valid(...Object.values(PaymentSources)),
  paymentReference: Joi.string(),
  paymentDate: Joi.date(),
  paymentStatus: Joi.string().valid(...Object.values(PaymentStatus)),
  notes: Joi.string(),
  isVerified: Joi.boolean(),
  verifiedBy: Joi.string().regex(/^[0-9a-fA-F]{24}$/),
  reportedBy: Joi.string().regex(/^[0-9a-fA-F]{24}$/),
});
