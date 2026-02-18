import { CatalogType, EnumParameterAction } from '@shared/enum/enum-parameter.enum';
import * as Joi from 'joi';

export const createEnumParameterSchema = Joi.object({
  name: Joi.string()
    .required()
    .valid(...Object.values(CatalogType)),
  description: Joi.string().optional(),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  isDefault: Joi.boolean().optional().default(false),
  values: Joi.array().items(
    Joi.object({
      value: Joi.string().required(),
      isActive: Joi.boolean().optional().default(true),
    }),
  ),
});

export const updateEnumParameterSchema = Joi.object({
  description: Joi.string().optional(),
});

export const updateEnumParameterValueSchema = Joi.object({
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  valueId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .when('action', {
      is: Joi.valid(
        EnumParameterAction.AGREGATE,
        EnumParameterAction.REMOVE,
        EnumParameterAction.UPDATE,
        EnumParameterAction.DEFAULT,
      ),
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  value: Joi.string().when('action', {
    is: Joi.valid(EnumParameterAction.NEW_VALUE, EnumParameterAction.UPDATE),
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  isDefault: Joi.boolean().optional().default(false),
  action: Joi.string()
    .required()
    .valid(...Object.values(EnumParameterAction)),
});
