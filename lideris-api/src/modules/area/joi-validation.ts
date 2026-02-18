import * as Joi from 'joi';

export const createAreaSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().optional(),
  companyId: Joi.string().required(),
  departmentId: Joi.string().required(),
});

export const updateAreaSchema = createAreaSchema.fork(
  Object.keys(createAreaSchema.describe().keys),
  (schema) => schema.optional(),
);
