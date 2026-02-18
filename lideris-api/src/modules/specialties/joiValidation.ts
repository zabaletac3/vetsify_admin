import { SpecialityDomain } from '@shared/enum/speciality.enum';
import * as Joi from 'joi';

export const createSpecialtyValidation = Joi.object({
  code: Joi.string().required(),
  name: Joi.string().required(),
  description: Joi.string().optional(),
  domain: Joi.string()
    .allow(...Object.values(SpecialityDomain))
    .required(),
  requiresOperatingRoom: Joi.boolean().optional().default(false),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  isActive: Joi.boolean().optional().default(true),
});

export const updateSpecialtyValidation = createSpecialtyValidation
  .fork(['companyId'], (schema) =>
    schema.forbidden().messages({
      'any.unknown': '"companyId" is not allowed during update',
      'any.forbidden': '"companyId" is forbidden during update',
    }),
  )
  .fork(
    Object.keys(createSpecialtyValidation.describe().keys).filter((key) => key !== 'companyId'),
    (schema) => schema.optional(),
  );
