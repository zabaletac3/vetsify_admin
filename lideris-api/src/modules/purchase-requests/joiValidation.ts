import { Currency, LevelOfPriority } from '@shared/enum/generic.enum';
import { PurchaseItemType, PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import * as Joi from 'joi';

import { MovementType } from '../inventory/inventory.enum';

export const CreatePurchaseRequestSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().required(),
  items: Joi.array()
    .items(
      Joi.object({
        idProduct: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
        idService: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
        quantity: Joi.number().required(),
      }).xor('idProduct', 'idService'),
    )
    .optional(),
  department: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  area: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  companyId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  evidences: Joi.array()
    .items(
      Joi.object({
        type: Joi.string().valid('video', 'image', 'url', 'document').required(),
        fileUrl: Joi.string().optional(),
        description: Joi.string().required(),
        documentId: Joi.string()
          .pattern(/^[0-9a-fA-F]{24}$/)
          .optional(),
        timestamp: Joi.date().required(),
      })
        .xor('fileUrl', 'documentId')
        .messages({
          'object.xor': 'You must send only one: fileUrl or documentId',
        }),
    )
    .optional(),
  currency: Joi.string()
    .allow(...Object.values(Currency))
    .required(),
  isUrgent: Joi.boolean().default(false).optional(),
  priority: Joi.string()
    .valid(...Object.values(LevelOfPriority))
    .optional(),
  hasContract: Joi.boolean().default(false).optional(),
  isContractExtension: Joi.boolean().default(false).optional(),
  contract: Joi.object().optional(),
  previousPurchaseOrderId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
});

export const CreateProductOrServiceSchema = Joi.object({
  type: Joi.string()
    .valid(...Object.values(PurchaseItemType))
    .required(),
  companyId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  name: Joi.string().required(),
  description: Joi.string().optional(),
  images: Joi.array().items(Joi.string()).optional(),
  measurementMagnitude: Joi.string().optional(),
  unitMeasure: Joi.string().optional(),
  dimensions: Joi.string().optional(),
  weight: Joi.number().optional(),
  urls: Joi.array().items(Joi.string()).optional(),
  categorySupplierIds: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .optional(),
});

export const UpdatePurchaseRequestSchema = Joi.object({
  title: Joi.string().optional(),
  description: Joi.string().optional(),
  items: Joi.array()
    .items(
      Joi.object({
        idProduct: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
        idService: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
        quantity: Joi.number().required(),
      }).xor('idProduct', 'idService'),
    )
    .optional(),
  evidences: Joi.array()
    .items(
      Joi.object({
        type: Joi.string().valid('video', 'image', 'url', 'document').required(),
        fileUrl: Joi.string().optional(),
        documentId: Joi.string()
          .pattern(/^[0-9a-fA-F]{24}$/)
          .optional(),
        description: Joi.string().required(),
        timestamp: Joi.date().required(),
      })
        .xor('fileUrl', 'documentId')
        .messages({
          'object.xor': 'You must send only one: fileUrl or documentId',
        }),
    )
    .optional(),
  currency: Joi.string()
    .allow(...Object.values(Currency))
    .optional(),
  isUrgent: Joi.boolean().optional(),
  priority: Joi.string()
    .valid(...Object.values(LevelOfPriority))
    .optional(),
  status: Joi.string()
    .valid(...Object.values(PurchaseRequestStatus))
    .optional(),
  lastReasonRejection: Joi.string().optional(),
  cancelledReason: Joi.string().optional(),
  requestCorrection: Joi.string().optional(),
  department: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  area: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
});

export const PurchaseRequestFilterSchema = Joi.object({
  companyId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  userId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  status: Joi.string()
    .valid(...Object.values(PurchaseRequestStatus))
    .optional(),
});

export const ConsolidationFilterSchema = Joi.object({
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  status: Joi.string().valid('new', 'onReview', 'correction').optional(),
  departmentId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  areaId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  priority: Joi.string()
    .valid(...Object.values(LevelOfPriority))
    .optional(),
  categorySupplierId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  itemType: Joi.string()
    .valid(...Object.values(PurchaseItemType))
    .optional(),
});

export const HandleProductsSchema = Joi.object({
  type: Joi.string()
    .valid(...Object.values(MovementType))
    .required(),
  purchaseRequestId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  productIds: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .optional(),
});
