import * as Joi from 'joi';

import { MovementType } from '../inventory/inventory.enum';

export const inventoryMovementSchema = Joi.object({
  productId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  warehouseId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  slot: Joi.string().optional(),
  departmentId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  type: Joi.string().valid(...Object.values(MovementType)),
  quantity: Joi.number().required(),
  batchNumber: Joi.string().optional(),
  reason: Joi.string().optional(),
  reference: Joi.string().optional(),
  expirationDate: Joi.string().optional(),
  performedBy: Joi.string().optional(),
});
