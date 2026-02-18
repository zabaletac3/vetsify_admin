import * as Joi from 'joi';
import {
  EvaluatableEntityType,
  EvaluationType,
  EvaluationStatus,
  CriterionType,
  EvaluationConstants,
  EvaluationTemplateType,
} from '@shared/enum/evaluation.enum';
import { TypeQuery } from '@shared/enum/generic.enum';

// ObjectId validation pattern
const objectId = Joi.string().pattern(/^[0-9a-fA-F]{24}$/);

// Validation schema for EvaluationResponseDto
const evaluationResponseSchema = Joi.object({
  criterionId: objectId.required(),
  score: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .required(),
  comment: Joi.string().optional(),
});

// Validation schema for CreateEvaluationDto
export const createEvaluationSchema = Joi.object({
  entityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .required(),
  entityId: objectId.required(),
  templateId: objectId.required(),
  evaluationType: Joi.string()
    .valid(...Object.values(EvaluationType))
    .optional(),
  evaluatedBy: objectId.required(),
  companyId: objectId.required(),
  evaluatedAt: Joi.date().optional(),
  comments: Joi.string().optional(),
  responses: Joi.array().items(evaluationResponseSchema).min(1).required(),
});

// Validation schema for UpdateEvaluationDto
export const updateEvaluationSchema = Joi.object({
  responses: Joi.array().items(evaluationResponseSchema).min(1).optional(),
  evaluationType: Joi.string()
    .valid(...Object.values(EvaluationType))
    .optional(),
  evaluatedAt: Joi.date().optional(),
  comments: Joi.string().optional(),
  updateReason: Joi.string().optional(),
});

// Validation schema for EvaluationFiltersDto
export const evaluationFiltersSchema = Joi.object({
  entityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .optional(),
  evaluationType: Joi.string()
    .valid(...Object.values(EvaluationType))
    .optional(),
  minScore: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .optional(),
  maxScore: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  evaluatorId: objectId.optional(),
  limit: Joi.number().min(1).max(100).default(10).optional(),
  skip: Joi.number().min(0).default(0).optional(),
});

// Validation schema for CreateEvaluationCriterionDto
export const createEvaluationCriterionSchema = Joi.object({
  name: Joi.string().required().trim().max(255),
  description: Joi.string().required().trim().max(1000),
  weight: Joi.number().min(1).max(100).required(),
  type: Joi.string()
    .valid(...Object.values(CriterionType))
    .required(),
  options: Joi.array().items(Joi.string().trim()).when('type', {
    is: CriterionType.OPTIONS,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  required: Joi.boolean().default(true).optional(),
  minValue: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .default(EvaluationConstants.MIN_SCORE)
    .optional(),
  maxValue: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .default(EvaluationConstants.MAX_SCORE)
    .optional(),
  instructions: Joi.string().optional(),
  category: Joi.array().items(Joi.string().trim()).optional(),
  companyId: objectId.optional(),
});

// Validation schema for criteria within templates (without companyId)
export const createTemplateCriterionSchema = Joi.object({
  name: Joi.string().required().trim().max(255),
  description: Joi.string().required().trim().max(1000),
  weight: Joi.number().min(1).max(100).required(),
  type: Joi.string()
    .valid(...Object.values(CriterionType))
    .required(),
  options: Joi.array().items(Joi.string().trim()).when('type', {
    is: CriterionType.OPTIONS,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  required: Joi.boolean().default(true).optional(),
  minValue: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .default(EvaluationConstants.MIN_SCORE)
    .optional(),
  maxValue: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .default(EvaluationConstants.MAX_SCORE)
    .optional(),
  instructions: Joi.string().optional(),
  category: Joi.array().items(Joi.string().trim()).optional(),
});

// Validation schema for UpdateEvaluationCriterionDto
export const updateEvaluationCriterionSchema = Joi.object({
  name: Joi.string().trim().max(255).optional(),
  description: Joi.string().trim().max(1000).optional(),
  weight: Joi.number().min(1).max(100).optional(),
  type: Joi.string()
    .valid(...Object.values(CriterionType))
    .optional(),
  options: Joi.array()
    .items(Joi.string().trim())
    .when('type', {
      is: CriterionType.OPTIONS,
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .optional(),
  required: Joi.boolean().optional(),
  minValue: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .optional(),
  maxValue: Joi.number()
    .min(EvaluationConstants.MIN_SCORE)
    .max(EvaluationConstants.MAX_SCORE)
    .optional(),
  instructions: Joi.string().optional(),
  category: Joi.array().items(Joi.string().trim()).optional(),
  isActive: Joi.boolean().optional(),
});

// Validation schema for CreateEvaluationTemplateDto
export const createEvaluationTemplateSchema = Joi.object({
  name: Joi.string().required().trim().max(255),
  description: Joi.string().required().trim().max(1000),
  applicableEntityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .required(),
  criteria: Joi.array()
    .items(createTemplateCriterionSchema)
    .min(1)
    .max(EvaluationConstants.MAX_CRITERIA_PER_TEMPLATE)
    .required(),
  createdBy: objectId.required(),
  companyId: objectId.required(),
  isActive: Joi.boolean().default(true).optional(),
  totalWeight: Joi.number().default(EvaluationConstants.DEFAULT_WEIGHT).optional(),
  type: Joi.string()
    .valid(...Object.values(EvaluationTemplateType))
    .default(EvaluationTemplateType.CUSTOM)
    .optional(),
  tags: Joi.array().items(Joi.string().trim()).optional(),
});

// Validation schema for UpdateEvaluationTemplateDto
export const updateEvaluationTemplateSchema = Joi.object({
  name: Joi.string().trim().max(255).optional(),
  description: Joi.string().trim().max(1000).optional(),
  criteria: Joi.array()
    .items(objectId)
    .min(1)
    .max(EvaluationConstants.MAX_CRITERIA_PER_TEMPLATE)
    .optional(),
  isActive: Joi.boolean().optional(),
  version: Joi.string().optional(),
  tags: Joi.array().items(Joi.string().trim()).optional(),
  updateReason: Joi.string().optional(),
});

// Validation schema for restore parameters
export const restoreEvaluationVersionSchema = Joi.object({
  reason: Joi.string().trim().max(500).optional(),
});

// Validation schema for audit filters
export const auditFiltersSchema = Joi.object({
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  entityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .optional(),
  companyId: objectId.optional(),
  action: Joi.string().valid('CREATED', 'UPDATED', 'DELETED', 'RESTORED').optional(),
  limit: Joi.number().min(1).max(100).default(20).optional(),
  offset: Joi.number().min(0).default(0).optional(),
});

// Validation schema for audit export
export const exportAuditSchema = Joi.object({
  format: Joi.string().valid('json', 'csv').default('json'),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  entityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .optional(),
  userId: objectId.optional(),
  action: Joi.string().valid('CREATED', 'UPDATED', 'DELETED', 'RESTORED').optional(),
});

// Validation schema for user activity filters
export const userActivityFiltersSchema = Joi.object({
  limit: Joi.number().min(1).max(100).default(20).optional(),
  offset: Joi.number().min(0).default(0).optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  action: Joi.array()
    .items(Joi.string().valid('CREATED', 'UPDATED', 'DELETED', 'RESTORED'))
    .optional(),
});

// Validation schema for advanced statistics filters
export const advancedStatsFiltersSchema = Joi.object({
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  evaluationType: Joi.string()
    .valid(...Object.values(EvaluationType))
    .optional(),
});

// Validation schema for recalculate filters
export const recalculateFiltersSchema = Joi.object({
  id: objectId.required(),
});

// Custom validation for MongoDB ObjectId with flexible format
const flexibleObjectId = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .required();

// Validation schema for entity parameters
export const entityParamsSchema = Joi.object({
  entityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .required(),
  entityId: flexibleObjectId.required(),
});

// Validation schema for evaluation ID
export const evaluationIdSchema = Joi.object({
  id: flexibleObjectId.required(),
});

// Validation schema for audit parameters
export const auditParamsSchema = Joi.object({
  id: flexibleObjectId.required(),
});

// Validation schema for evaluation restoration
export const restoreParamsSchema = Joi.object({
  id: flexibleObjectId.required(),
  auditId: flexibleObjectId.required(),
});

// Validation schema for template parameters
export const templateParamsSchema = Joi.object({
  entityType: Joi.string()
    .valid(...Object.values(EvaluatableEntityType))
    .required(),
});

// Exportar todos los esquemas para uso en el controlador
export const evaluationValidationSchemas = {
  createEvaluationSchema,
  updateEvaluationSchema,
  evaluationFiltersSchema,
  createEvaluationCriterionSchema,
  updateEvaluationCriterionSchema,
  createEvaluationTemplateSchema,
  updateEvaluationTemplateSchema,
  restoreEvaluationVersionSchema,
  auditFiltersSchema,
  exportAuditSchema,
  userActivityFiltersSchema,
  advancedStatsFiltersSchema,
  recalculateFiltersSchema,
  entityParamsSchema,
  evaluationIdSchema,
  auditParamsSchema,
  restoreParamsSchema,
  templateParamsSchema,
};

// Funciones de validación personalizadas
export const validateEvaluationCreation = (data: any) => {
  return createEvaluationSchema.validate(data);
};

export const validateEvaluationUpdate = (data: any) => {
  return updateEvaluationSchema.validate(data);
};

export const validateEvaluationFilters = (data: any) => {
  return evaluationFiltersSchema.validate(data);
};

export const validateEvaluationCriterionCreation = (data: any) => {
  return createEvaluationCriterionSchema.validate(data);
};

export const validateEvaluationTemplateCreation = (data: any) => {
  return createEvaluationTemplateSchema.validate(data);
};

export const validateEntityParams = (params: any) => {
  return entityParamsSchema.validate(params);
};

export const validateEvaluationId = (params: any) => {
  return evaluationIdSchema.validate(params);
};

export const validateAuditParams = (params: any) => {
  return auditParamsSchema.validate(params);
};

export const validateRestoreParams = (params: any) => {
  return restoreParamsSchema.validate(params);
};

export const validateTemplateParams = (params: any) => {
  return templateParamsSchema.validate(params);
};

export const validateRestoreEvaluationVersion = (body: any) => {
  return restoreEvaluationVersionSchema.validate(body);
};

export const validateAuditFilters = (query: any) => {
  return auditFiltersSchema.validate(query);
};

export const validateExportAudit = (query: any) => {
  return exportAuditSchema.validate(query);
};

export const validateUserActivityFilters = (query: any) => {
  return userActivityFiltersSchema.validate(query);
};

export const validateAdvancedStatsFilters = (query: any) => {
  return advancedStatsFiltersSchema.validate(query);
};

export const validateRecalculateFilters = (params: any) => {
  return recalculateFiltersSchema.validate(params);
};
