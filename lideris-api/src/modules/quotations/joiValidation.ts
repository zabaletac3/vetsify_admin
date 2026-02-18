import * as Joi from 'joi';
import {
  ItemType,
  TaxStrategy,
  QuotationStatus,
  PaymentType,
  PaymentMethod,
  ConditionPayment,
  InstallementOption,
  PaymentFrecuency,
  PaymentValueType,
} from '@shared/enum/quotations.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

export const createQuotationSchema = Joi.object({
  companyId: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Company ID must be a valid ObjectId',
    }),
  prePurchaseOrderId: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Pre Purchase Order ID must be a valid ObjectId',
    }),
  supplierId: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Supplier ID must be a valid ObjectId',
    }),
});

export const updateQuotationSchema = Joi.object({
  supplierId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  status: Joi.string()
    .valid(...Object.values(QuotationStatus))
    .optional(),
  rejectionReason: Joi.string().optional(),
  taxStrategy: Joi.string()
    .valid(...Object.values(TaxStrategy))
    .optional(),
  globalTaxRate: Joi.number().min(0).optional(),
  shippingCost: Joi.number().min(0).optional(),
  globalDiscountPercentage: Joi.number().min(0).optional(),
  deliveryDate: Joi.date().optional(),
  additionalAgreements: Joi.string().optional(),
  observations: Joi.string().optional(),
  documentUrls: Joi.array().items(Joi.string()).optional(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PaymentMethod))
    .optional(),
  paymentType: Joi.string()
    .valid(...Object.values(PaymentType))
    .optional(),
  addOrRemoveItems: Joi.array()
    .items(
      Joi.object({
        action: Joi.string()
          .valid(...Object.values(AddOrRemoveQuery))
          .required(),
        type: Joi.string()
          .valid(...Object.values(ItemType))
          .required(),
        itemId: Joi.string()
          .regex(/^[0-9a-fA-F]{24}$/)
          .required(),
        unitPrice: Joi.number().positive().required(),
        quantity: Joi.number().positive().required(),
      }),
    )
    .optional(),
  updateItemTaxes: Joi.array()
    .items(
      Joi.object({
        itemId: Joi.string()
          .regex(/^[0-9a-fA-F]{24}$/)
          .required(),
        taxRate: Joi.number().min(0).max(100).required(),
      }),
    )
    .optional(),
  addOrRemoveDocumentUrls: Joi.array()
    .items(
      Joi.object({
        action: Joi.string()
          .valid(...Object.values(AddOrRemoveQuery))
          .required(),
        documentUrl: Joi.string()
          .regex(/^[0-9a-fA-F]{24}$/)
          .required(),
      }),
    )
    .optional(),
  paymentTerms: Joi.object({
    method: Joi.string()
      .valid(...Object.values(PaymentType))
      .required(),
    creditDays: Joi.number().min(1).optional(),
    conditionPayment: Joi.string()
      .valid(...Object.values(ConditionPayment))
      .optional(),
    advancePercentage: Joi.number().min(1).optional(),
    deferredBalanceDays: Joi.number().min(1).optional(),
    frecuency: Joi.string()
      .valid(...Object.values(PaymentFrecuency))
      .optional(),
    numberOfPayments: Joi.number().min(1).optional(),
    dayOfWeek: Joi.string().optional(),
    paymentDates: Joi.array().items(Joi.date()).optional(),
    installmentsQuantity: Joi.number().min(1).optional(),
    installementOption: Joi.string()
      .valid(...Object.values(InstallementOption))
      .optional(),
    installmentsPercentage: Joi.array().items(Joi.number().min(0).max(100)).optional(),
    installementsValues: Joi.array().items(Joi.number().min(0)).optional(),
    additionalInformation: Joi.string().optional(),
    paymentValueType: Joi.string()
      .valid(...Object.values(PaymentValueType))
      .optional(),
  }).optional(),
  updateItemQuantities: Joi.array()
    .items(
      Joi.object({
        itemId: Joi.string()
          .regex(/^[0-9a-fA-F]{24}$/)
          .required(),
        quantity: Joi.number().positive().required().messages({
          'number.positive': 'Quantity must be greater than 0',
        }),
        unitPrice: Joi.number().positive().optional().messages({
          'number.positive': 'Unit price must be greater than 0',
        }),
      }),
    )
    .optional(),
  justificationForApproval: Joi.string().optional(),
  expirationDate: Joi.date().optional(),
  isContract: Joi.boolean().optional(),
  initContractDate: Joi.date().optional(),
  endContractDate: Joi.date().optional(),
});

export const approveQuotationSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(QuotationStatus))
    .required(),
  justificationForApproval: Joi.string().optional(),
  insufficientQuotesJustification: Joi.string().optional(),
  createConsolidatedOrder: Joi.boolean().optional().default(false),
});

export const requestReviewSchema = Joi.object({
  quotationId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Quotation ID must be a valid ObjectId',
    }),
  action: Joi.string()
    .valid(...Object.values([QuotationStatus.REQUEST_REVIEW, QuotationStatus.REQUEST_REVIEW_DONE]))
    .required(),
  justificationForRequestReview: Joi.string().optional().when('action', {
    is: QuotationStatus.REQUEST_REVIEW_DONE,
    then: Joi.forbidden(),
  }),
});
