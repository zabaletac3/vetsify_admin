import * as Joi from 'joi';

export const createWarehouseSchema = Joi.object({
  name: Joi.string().required(),
  code: Joi.string().optional(),
  // description: Joi.string().required(),
  companyId: Joi.string().required(),
  location: Joi.string().optional(),
  capacity: Joi.number().optional(),
  storageType: Joi.string().optional(),
  temperatureControlled: Joi.boolean().optional(),
  slots: Joi.array().items(Joi.string()).optional(),
});

export const updateWarehouseSchema = createWarehouseSchema.fork(
  Object.keys(createWarehouseSchema.describe().keys),
  (schema) => schema.optional(),
);
