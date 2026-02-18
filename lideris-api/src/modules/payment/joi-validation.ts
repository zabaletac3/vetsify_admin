import * as Joi from 'joi';
import { values } from 'pdf-lib';
import { BankAccount } from '@shared/enum/supplier.enum';

import { PaymentAction } from './enums/payment-action.enum';
import { PaymentMethodType, PaymentTransactionResult } from './enums/payment.enum';

const objectIdValidation = Joi.string().regex(/^[0-9a-fA-F]{24}$/);

const paymentItemSchema = Joi.object({
  paymentId: objectIdValidation.required(),
  approvedAmount: Joi.number().positive().required(),
  bankAccountNumber: Joi.string().optional(),
});

const approvePayloadSchema = Joi.object({
  payments: Joi.array().items(paymentItemSchema).min(1).required(),
  comments: Joi.string().optional(),
});

const schedulePaymentItemSchema = Joi.object({
  paymentId: objectIdValidation.required(),
  scheduledPaymentDate: Joi.date().required(),
});

const schedulePayloadSchema = Joi.object({
  payments: Joi.array().items(schedulePaymentItemSchema).min(1).required(),
  notes: Joi.string().optional(),
});

const executePaymentItemSchema = Joi.object({
  paymentId: objectIdValidation.required(),
  amount: Joi.number().positive().required(),
  paymentDate: Joi.date().required(),
  reference: Joi.string().optional(),
});

const executeIndividualPaymentItemSchema = Joi.object({
  paymentId: objectIdValidation.required(),
  transactionResult: Joi.string()
    .valid(...Object.values(PaymentTransactionResult))
    .required(),
  paymentExecutionDate: Joi.date().required(),
  bankReceiptUrl: Joi.string().uri().required(),
  reference: Joi.string().optional(),
  failedReason: Joi.string().when('transactionResult', {
    is: PaymentTransactionResult.FAILED,
    then: Joi.required(),
    otherwise: Joi.forbidden(),
  }),
});

const executePayloadSchema = Joi.object({
  payments: Joi.array().items(executePaymentItemSchema).min(1).required(),
  bankReference: Joi.string().optional(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PaymentMethodType))
    .optional(),
});

const generateBankPaymentFilePayloadSchema = Joi.object({
  bank: Joi.string()
    .valid(...Object.values(BankAccount))
    .required(),
  companyId: Joi.string().required(),
  payments: Joi.array().items(Joi.string()).min(1).required(),
});

export const companyIdParamSchema = Joi.object({
  companyId: objectIdValidation.required(),
});

export const paymentsFilterSchema = Joi.object({
  search: Joi.string().optional(),
  totalValueInitial: Joi.number().optional(),
  totalValueFinal: Joi.number().optional(),
  pendingBalanceInitial: Joi.number().optional(),
  pendingBalanceFinal: Joi.number().optional(),
  programedInitialDate: Joi.date().optional(),
  programedEndDate: Joi.date().optional(),
  isProgramed: Joi.boolean().optional(),
  limitInitialDate: Joi.date().optional(),
  limitEndDate: Joi.date().optional(),
  status: Joi.array().items(Joi.string()).optional(),
});

const matchPaymentPayloadSchema = Joi.object({
  documentUrl: Joi.string().uri().required(),
  companyId: objectIdValidation.required(),
  lookbackDays: Joi.number().integer().min(1).optional(),
  dateRange: Joi.object({
    from: Joi.date().iso().optional(),
    to: Joi.date().iso().min(Joi.ref('from')).optional(),
  }).optional(),
  maxCandidates: Joi.number().integer().min(1).max(1000).optional(),
})
  .nand('lookbackDays', 'dateRange')
  .messages({
    'object.nand': 'Cannot provide both "lookbackDays" and "dateRange" simultaneously',
  });

export const handlerPaymentSchema = Joi.object({
  action: Joi.string()
    .valid(...Object.values(PaymentAction))
    .required(),
  payload: Joi.when('action', {
    switch: [
      { is: PaymentAction.APPROVE_TOTAL, then: approvePayloadSchema },
      { is: PaymentAction.APPROVE_PARTIAL, then: approvePayloadSchema },
      { is: PaymentAction.SCHEDULE, then: schedulePayloadSchema },
      { is: PaymentAction.MATCH_PAYMENT_WITH_AGENT, then: matchPaymentPayloadSchema },
      { is: PaymentAction.EXECUTE_PAYMENT, then: executePayloadSchema },
      { is: PaymentAction.GENERATE_BANK_FILE, then: generateBankPaymentFilePayloadSchema },
      { is: PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL, then: executeIndividualPaymentItemSchema },
    ],
    otherwise: Joi.forbidden(),
  }).required(),
});
