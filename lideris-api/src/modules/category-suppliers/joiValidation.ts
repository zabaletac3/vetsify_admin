import * as Joi from 'joi';
import { CategoryStatus, CategoryType } from '@shared/enum/categories-suppliers.enum';

export const createSupplierCategorySchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().optional(),
  type: Joi.string()
    .valid(...Object.values(CategoryType))
    .default(CategoryType.PRODUCT),
  status: Joi.string()
    .valid(...Object.values(CategoryStatus))
    .default(CategoryStatus.ACTIVE),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Company ID must be a valid MongoDB ObjectId',
    })
    .messages({
      'string.empty': 'Company ID is required',
      'any.required': 'Company ID is required',
    })
    .required(),
});

export const updateSupplierCategorySchema = Joi.object({
  name: Joi.string().optional(),
  description: Joi.string().optional(),
  type: Joi.string()
    .valid(...Object.values(CategoryType))
    .optional(),
  status: Joi.string()
    .valid(...Object.values(CategoryStatus))
    .optional(),
});
