import * as Joi from 'joi';
import { PrePurchaseOrderStatus } from '@shared/enum/pre-purchase-order.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { LevelOfPriority } from '@shared/enum/generic.enum';

export const PrePurchaseOrderFiltersSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(PrePurchaseOrderStatus))
    .optional(),

  priority: Joi.string().valid('Alta', 'Media', 'Baja').optional(),

  userResponsibleId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),

  areaId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),

  departmentId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),

  companyId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),

  title: Joi.string().min(1).max(255).optional(),

  description: Joi.string().min(1).max(1000).optional(),

  startDate: Joi.date().iso().optional(),

  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),

  minItems: Joi.number().integer().min(0).optional(),

  maxItems: Joi.number().integer().min(Joi.ref('minItems')).optional(),

  serial: Joi.string().min(1).max(50).optional(),
});

export const PaginationPrePurchaseOrderSchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(10),

  skip: Joi.number().integer().min(0).default(0),

  filters: PrePurchaseOrderFiltersSchema.optional(),
});

export const UpdatePrePurchaseOrderSchema = Joi.object({
  removeQuotationIds: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .optional(),
  addOrremoveDocumentUrls: Joi.object({
    action: Joi.string()
      .valid(...Object.values(AddOrRemoveQuery))
      .required(),
    documentUrl: Joi.string().required(),
  }).optional(),
  priority: Joi.string()
    .valid(...Object.values(LevelOfPriority))
    .optional(),
});

export const PrePurchaseOrderIdSchema = Joi.object({
  id: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid ID format. Must be a valid MongoDB ObjectId.',
      'any.required': 'ID is required',
    }),
});
