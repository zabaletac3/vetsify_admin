import { ServiceLevelOfComplexity } from '@shared/enum/service.enum';
import * as Joi from 'joi';

export const createServiceCategorySchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
});

export const updateServiceCategorySchema = createServiceCategorySchema
  .fork(['companyId'], (schema) =>
    schema.forbidden().messages({
      'any.unknown': '"companyId" is not allowed during update',
      'any.forbidden': '"companyId" is forbidden during update',
    }),
  )
  .fork(
    Object.keys(createServiceCategorySchema.describe().keys).filter((key) => key !== 'companyId'),
    (schema) => schema.optional(),
  );

export const createServiceSchema = Joi.object({
  name: Joi.string().required(),
  type: Joi.string().valid('product', 'service').required(),
  description: Joi.string().optional(),

  categoryServiceId: Joi.string().required(),
  serviceType: Joi.string().required(),

  procedureType: Joi.string().optional(),
  levelOfComplexity: Joi.string()
    .allow(...Object.values(ServiceLevelOfComplexity))
    .optional(),

  isBillable: Joi.boolean().optional(),
  ivaExempt: Joi.boolean().optional(),
  isExternal: Joi.boolean().optional(),

  estimatedTime: Joi.string().optional(),
  requirements: Joi.string().optional(),

  checklists: Joi.array().items(Joi.string()).optional(),

  includedMaterials: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        description: Joi.string().required(),
        quantity: Joi.number().optional(),
      }),
    )
    .optional(),

  excludedMaterials: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        description: Joi.string().required(),
        quantity: Joi.number().optional(),
      }),
    )
    .optional(),

  executionLocation: Joi.array().items(Joi.string()).optional(),

  requiresScheduling: Joi.boolean().optional(),

  responsibleProfessionalType: Joi.array().items(Joi.string()).optional(),

  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),

  departmentId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),

  images: Joi.array().items(Joi.string()).optional(),
  urls: Joi.array().items(Joi.string()).optional(),
  measurementMagnitude: Joi.string().optional(),
  categorySupplierIds: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),

  inRevision: Joi.boolean().optional(),
}).messages({
  'any.required': '{{#label}} is required',
  'any.only': '{{#label}} must be {{#valids}}',
});

export const updateServiceSchema = createServiceSchema
  .fork(['companyId', 'categoryServiceId'], (schema) =>
    schema.forbidden().messages({
      'any.unknown': '"{#label}" is not allowed during update',
      'any.forbidden': '"{#label}" is forbidden during update',
    }),
  )
  .fork(
    Object.keys(createServiceSchema.describe().keys).filter(
      (key) => !['companyId', 'code', 'categoryServiceId'].includes(key),
    ),
    (schema) => schema.optional(),
  );

export const searchServiceSchema = Joi.object({
  name: Joi.string().optional(),
  type: Joi.string().valid('product', 'service').optional(),
  description: Joi.string().optional(),
  code: Joi.string().optional(),
  cupsCode: Joi.string().optional(),
  categoryServiceId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  serviceType: Joi.string().optional(),
  procedureType: Joi.string().optional(),
  levelOfComplexity: Joi.string()
    .allow(...Object.values(ServiceLevelOfComplexity))
    .optional(),
  isBillable: Joi.boolean().optional(),
  ivaExempt: Joi.boolean().optional(),
  isExternal: Joi.boolean().optional(),
  requiresScheduling: Joi.boolean().optional(),
  inRevision: Joi.boolean().optional(),
});
