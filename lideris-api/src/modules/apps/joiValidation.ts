import * as Joi from 'joi';

export const createAppSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
});

export const updateAppSchema = createAppSchema.fork(
  Object.keys(createAppSchema.describe().keys),
  (schema) => schema.optional(),
);

export const createParentSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().optional(),
  app: Joi.string().optional(),
});

export const updateParentSchema = createParentSchema.fork(
  Object.keys(createParentSchema.describe().keys),
  (schema) => schema.optional(),
);
