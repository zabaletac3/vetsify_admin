import * as Joi from 'joi';
import { PurchaseOrderReceptionType, PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import { Currency, LevelOfPriority } from '@shared/enum/generic.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { PurchaseOrderDeliveryAction } from '@shared/enum/purchase-order.enum';
import { ItemType, PaymentMethod, PaymentType } from '@shared/enum/quotations.enum';

/**
 * Esquema de validación para items simplificados
 */
export const CreatePurchaseOrderItemSchema = Joi.object({
  itemId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/, 'valid MongoDB ObjectId')
    .required(),

  itemType: Joi.string()
    .valid(...Object.values(ItemType))
    .required(),

  quantity: Joi.number().integer().min(1).required().messages({
    'number.base': 'quantity must be a number',
    'number.integer': 'quantity must be an integer',
    'number.min': 'quantity must be at least 1',
    'any.required': 'quantity is required',
  }),

  unitPrice: Joi.number().min(0).optional().messages({
    'number.base': 'unitPrice must be a number',
    'number.min': 'unitPrice must be at least 0',
  }),

  taxRate: Joi.number().min(0).max(100).optional().messages({
    'number.base': 'taxRate must be a number',
    'number.min': 'taxRate must be at least 0',
    'number.max': 'taxRate must be less than or equal to 100',
  }),
});

/**
 * Esquema de validación principal para crear Purchase Order
 */
export const CreatePurchaseOrderSchema = Joi.object({
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'companyId must be a valid ObjectId',
      'any.required': 'companyId is required',
    }),

  purchaseRequestId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'purchaseRequestId must be a valid ObjectId',
    })
    .required()
    .messages({
      'any.required': 'purchaseRequestId is required',
    }),

  prePurchaseOrderId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'prePurchaseOrderId must be a valid ObjectId',
      'any.required': 'prePurchaseOrderId is required',
    }),

  quotationId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .messages({
      'string.pattern.base': 'quotationId must be a valid ObjectId',
    }),

  items: Joi.array().items(CreatePurchaseOrderItemSchema).min(1).required().messages({
    'array.base': 'items must be an array',
    'array.min': 'items must contain at least 1 item',
    'any.required': 'items is required',
  }),

  selectedSupplierId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'selectedSupplierId must be a valid ObjectId',
      'any.required': 'selectedSupplierId is required',
    }),

  currency: Joi.string()
    .valid(...Object.values(Currency))
    .optional()
    .default(Currency.COP),

  paymentMethod: Joi.string()
    .valid(...Object.values(PaymentMethod))
    .optional(),

  paymentType: Joi.string()
    .valid(...Object.values(PaymentType))
    .optional(),

  creditDays: Joi.number()
    .integer()
    .min(1)
    .when('paymentType', {
      is: PaymentType.CREDIT,
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .messages({
      'any.required': 'creditDays is required when paymentType is CREDIT',
      'number.min': 'creditDays must be at least 1',
    }),

  paymentDate: Joi.date().optional(),

  status: Joi.string()
    .valid(...Object.values(PurchaseOrderStatus))
    .optional()
    .default(PurchaseOrderStatus.new),

  signatureBy: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .messages({
          'string.pattern.base': 'signatureBy must be a valid ObjectId',
          'any.required': 'signatureBy is required',
        }),
    )
    .messages({
      'array.base': 'signatureBy must be an array',
      'array.items': 'signatureBy must be an array of ObjectIds',
      'any.required': 'signatureBy is required',
    })
    .optional(),

  paymentTerms: Joi.string().max(500).optional().messages({
    'string.max': 'paymentTerms must be less than or equal to 500 characters',
  }),

  estimatedDelivery: Joi.date().min('now').optional().messages({
    'date.min': 'estimatedDelivery must be a date in the future',
  }),

  deliveryAddress: Joi.string().max(300).optional(),

  additionalTermsAndConditions: Joi.string().max(1000).optional(),

  requiresAnalysis: Joi.boolean().optional().default(false),

  budgetAmount: Joi.number().min(0).optional(),

  priority: Joi.string()
    .valid(...Object.values(LevelOfPriority))
    .optional()
    .default(LevelOfPriority.low),

  shippingCost: Joi.number().min(0).optional().default(0),

  paymentSupportDocuments: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .messages({
          'string.pattern.base': 'paymentSupportDocuments must be a valid ObjectId',
          'any.required': 'paymentSupportDocuments is required',
        }),
    )
    .optional(),

  areaId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'areaId must be a valid ObjectId',
    })
    .optional(),

  responsibleDepartment: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'responsibleDepartment must be a valid ObjectId',
    })
    .required(),

  documentUrls: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .messages({
          'string.pattern.base': 'documentUrls must be a valid ObjectId',
        }),
    )
    .optional(),
});

export const UpdatePurchaseOrderSchema = Joi.object({
  items: Joi.array().items(Joi.string()).optional(),
  totalAmount: Joi.number().optional(),
  taxes: Joi.number().optional(),
  currency: Joi.string()
    .valid(...Object.values(Currency))
    .optional(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PaymentMethod))
    .optional(),
  paymentType: Joi.string()
    .valid(...Object.values(PaymentType))
    .optional(),
  creditDays: Joi.number().optional(),
  paymentDate: Joi.date().optional(),
  selectedSupplierId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  status: Joi.string()
    .valid(...Object.values(PurchaseOrderStatus))
    .optional(),
  signatureBy: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  paymentTerms: Joi.string().optional(),
  orderDate: Joi.date().optional(),
  estimatedDelivery: Joi.date().optional(),
  isDelivered: Joi.boolean().optional(),
  rejectionReason: Joi.string().optional(),
  requiresAnalysis: Joi.boolean().optional(),
  notesToAdd: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  notesToRemove: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  budgetAmount: Joi.number().optional(),
  priority: Joi.string()
    .valid(...Object.values(LevelOfPriority))
    .default(LevelOfPriority.low)
    .optional(),
  businessAdvisor: Joi.object({
    name: Joi.string().optional(),
    position: Joi.string().optional(),
    email: Joi.string().optional(),
    phone: Joi.string().optional(),
    emailAddress: Joi.string().optional(),
  }).optional(),
  paymentSupportDocuments: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  addOrRemoveDocumentUrls: Joi.object({
    action: Joi.string()
      .valid(...Object.values(AddOrRemoveQuery))
      .required(),
    documentUrl: Joi.string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
  }).optional(),
  addOrRemovePaymentSupportDocuments: Joi.array()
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
  additionalTermsAndConditions: Joi.string().optional(),
  deliveryAddress: Joi.string().optional(),
});

// Modelo Joi para receptionPurchaseOrderEvent

export const ReceptionPurchaseOrderEventSchema = Joi.object({
  typeReception: Joi.string()
    .valid(...Object.values(PurchaseOrderReceptionType))
    .required(),
  receptionDate: Joi.date().required(),
  receptionNotes: Joi.when('typeReception', {
    is: Joi.not(PurchaseOrderReceptionType.REJECTED),
    then: Joi.string().allow(null, '').optional(),
    otherwise: Joi.string().required(),
  }),
  items: Joi.when('typeReception', {
    is: Joi.not(PurchaseOrderReceptionType.REJECTED),
    then: Joi.array()
      .items(
        Joi.object({
          itemId: Joi.string()
            .regex(/^[0-9a-fA-F]{24}$/)
            .required(),
          quantity: Joi.number().min(1).required(),
        }),
      )
      .min(1)
      .required(),
    otherwise: Joi.array()
      .items(
        Joi.object({
          itemId: Joi.string()
            .regex(/^[0-9a-fA-F]{24}$/)
            .required(),
          quantity: Joi.number().min(1).required(),
        }),
      )
      .optional(),
  }),
  evidenceDocumentsIds: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .min(1)
    .optional(),
});

export const DeliverOrderDtoSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        itemId: Joi.string()
          .regex(/^[0-9a-fA-F]{24}$/)
          .required(),
        quantity: Joi.number().required(),
      }),
    )
    .min(1)
    .required(),
  deliveryNotes: Joi.string().optional(),
});

export const VerifyOtpDeliveryDtoSchema = Joi.object({
  otpCode: Joi.string().required(),
  finalNotes: Joi.string().optional(),
  deliveryObservations: Joi.string().optional(),
  evidenceUrls: Joi.array().items(Joi.string().uri()).optional(),
});

export const CancelOrderDtoSchema = Joi.object({
  cancellationReason: Joi.string().required(),
  additionalObservations: Joi.string().optional(),
});

export const RescheduleDeliveryDtoSchema = Joi.object({
  newEstimatedDelivery: Joi.date().required(),
  additionalObservations: Joi.string().optional(),
});

export const DeliveryObservationsDtoSchema = Joi.object({
  observations: Joi.string().optional(),
  evidenceUrls: Joi.array().items(Joi.string().uri()).optional(),
});

export const PurchaseOrderDeliveryHandleSchema = Joi.object({
  action: Joi.string()
    .valid(...Object.values(PurchaseOrderDeliveryAction))
    .required(),
  purchaseOrderId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  // When Action is init-delivery, deliverOrderDto is required
  deliverOrderDto: DeliverOrderDtoSchema.when('action', {
    is: PurchaseOrderDeliveryAction.INIT_DELIVERY,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  // When Action is deliver, verifyOtpDeliveryDto is required
  verifyOtpDeliveryDto: VerifyOtpDeliveryDtoSchema.when('action', {
    is: PurchaseOrderDeliveryAction.COMPLETE_DELIVERY,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  // When Action is reject, cancelOrderDto is required
  cancelOrderDto: CancelOrderDtoSchema.when('action', {
    is: PurchaseOrderDeliveryAction.REJECT,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  // When Action is reschedule, rescheduleDeliveryDto is required
  rescheduleDeliveryDto: RescheduleDeliveryDtoSchema.when('action', {
    is: PurchaseOrderDeliveryAction.RESCHEDULE,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  // When Action is update-delivery-observations, deliveryObservationsDto is required
  deliveryObservationsDto: DeliveryObservationsDtoSchema.when('action', {
    is: PurchaseOrderDeliveryAction.UPDATE_DELIVERY_OBSERVATIONS,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
});

export const CreatePaymentEventDtoSchema = Joi.object({
  amount: Joi.number().min(0).required(),
  dueDate: Joi.date().required(),
  invoice: Joi.object({
    invoiceDate: Joi.date().required(),
    documentUrl: Joi.string().uri().required(),
    documentName: Joi.string().required(),
  }).required(),
  notes: Joi.string().optional(),
});
