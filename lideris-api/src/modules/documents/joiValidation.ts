import * as Joi from 'joi';

export const createDocumentSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
  link: Joi.string().required(),
  size: Joi.number().required(),
  documentIds: Joi.array().items(Joi.string()).optional(),
  isPinned: Joi.boolean().optional(),
});

export const updateDocumentSchema = createDocumentSchema
  .fork(Object.keys(createDocumentSchema.describe().keys), (schema) => schema.optional())
  .append({
    justification: Joi.string().optional(),
  });
