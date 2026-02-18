import * as Joi from 'joi';

import { MovementType } from './inventory.enum';

const regerxObjectId = /^[0-9a-fA-F]{24}$/;

export const createInventorySchema = Joi.object({
  productId: Joi.string().regex(regerxObjectId).required(),
  currentStock: Joi.number().required(),
  minStockLevel: Joi.number().required(),
  maxStockLevel: Joi.number().optional(),
  location: Joi.string().optional(),
  lastRestockDate: Joi.date().optional(),
  nextRestockDate: Joi.date().optional(),
  isLowStock: Joi.boolean().optional(),
  batchNumber: Joi.string().optional(),
  batchExpiration: Joi.date().optional(),
  unitCost: Joi.number().optional(),
  totalValue: Joi.number().optional(),
  isActive: Joi.boolean().optional(),
});

export const updateInventorySchema = createInventorySchema.fork(
  Object.keys(createInventorySchema.describe().keys),
  (schema) => schema.optional(),
);

export const inventoryMovementSchema = Joi.object({
  productId: Joi.string().regex(regerxObjectId).required(),
  type: Joi.string()
    .valid(...Object.values(MovementType))
    .required(),
  quantity: Joi.number().min(1).required(),
  reason: Joi.string().optional(),
  reference: Joi.string().optional(),
  batchNumber: Joi.string().optional(),
  expirationDate: Joi.date().optional(),
  unitCost: Joi.number().optional(),
});
