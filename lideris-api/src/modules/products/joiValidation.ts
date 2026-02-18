import { InvimaStatus, MedicationType, Sex, SpecialControlType } from '@shared/enum/product.enum';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import * as Joi from 'joi';

export const createProductSchema = Joi.object({
  name: Joi.string().required(),
  type: Joi.string().valid('product', 'service').required(),
  brand: Joi.string().optional(),
  description: Joi.string().required(),
  supplierId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  departmentId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  categoryId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  weight: Joi.number().min(0).optional(),
  dimensions: Joi.string().optional(),
  unitMeasure: Joi.string().optional(),
  measurementMagnitude: Joi.string().optional(),
  images: Joi.array().items(Joi.string()).optional(),
  urls: Joi.array().items(Joi.string()).optional(),
  laboratory: Joi.string().optional(),
  invimaCode: Joi.string().optional(),
  cumCode: Joi.string().optional(),
  batchNumber: Joi.string().optional(),
  batchExpirationDate: Joi.string().optional(),
  slot: Joi.string().optional(),
  requiresBatch: Joi.boolean().optional(),
  invimaStatus: Joi.string()
    .valid(...Object.values(InvimaStatus))
    .optional(),
  invimaExpirationDate: Joi.string().optional(),
  medicationType: Joi.string()
    .valid(...Object.values(MedicationType))
    .optional(),
  pharmaceuticalForm: Joi.string().optional(),
  activePrinciple: Joi.string().optional(),
  concentration: Joi.string().optional(),
  commercialPresentation: Joi.string().optional(),
  requiresMedicalPrescription: Joi.boolean().optional(),
  hasSpecialControl: Joi.boolean().optional(),
  specialControlType: Joi.string()
    .valid(...Object.values(SpecialControlType))
    .optional(),
  applicableSex: Joi.string()
    .valid(...Object.values(Sex))
    .optional(),
  qrCode: Joi.string().optional(),
  ivaExempt: Joi.boolean().optional(),
  storageConditions: Joi.string().optional(),
  therapeuticIndications: Joi.string().optional(),
  contraindications: Joi.string().optional(),
  temperatureRequirements: Joi.string().optional(),
  price: Joi.number().min(0).optional(),
  priceRegulated: Joi.boolean().optional(),
  maxRegulatedPrice: Joi.number().min(0).optional(),
  requiresTraceability: Joi.boolean().optional(),
  minStockLevel: Joi.number().min(0).optional(),
  isActive: Joi.boolean().optional(),
  //Create dto fields
  quantity: Joi.number().min(0).default(0).optional(),
  inRevision: Joi.boolean().optional(),

  // CUando quantiti es mayor a cero se requiere warehouseId y departmentId
  warehouseId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .when('quantity', {
      is: Joi.number().greater(0), // Si quantity > 0
      then: Joi.required(), // warehouseId es requerido
      otherwise: Joi.optional(), // Si no, es opcional
    }),

  categorySupplierIds: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
});

export const updateProductSchema = createProductSchema
  .keys({
    currentStock: Joi.forbidden(),
  })
  .fork(Object.keys(createProductSchema.describe().keys), (schema) => schema.optional())
  .keys({
    currentStock: Joi.forbidden(),
    companyId: Joi.forbidden(),
    categoryId: Joi.forbidden(),
  });

export const searchProductSchema = Joi.object({
  name: Joi.string().optional(),
  type: Joi.string().valid('product', 'service').optional(),
  brand: Joi.string().optional(),
  description: Joi.string().optional(),
  categoryId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  weight: Joi.number().min(0).optional(),
  dimensions: Joi.string().optional(),
  unitMeasure: Joi.string().optional(),
  laboratory: Joi.string().optional(),
  invimaCode: Joi.string().optional(),
  cumCode: Joi.string().optional(),
  invimaStatus: Joi.string()
    .valid(...Object.values(InvimaStatus))
    .optional(),
  invimaExpirationDate: Joi.string().optional(),
  medicationType: Joi.string()
    .valid(...Object.values(MedicationType))
    .optional(),
  pharmaceuticalForm: Joi.string().optional(),
  activePrinciple: Joi.string().optional(),
  concentration: Joi.string().optional(),
  commercialPresentation: Joi.string().optional(),
  requiresMedicalPrescription: Joi.boolean().optional(),
  hasSpecialControl: Joi.boolean().optional(),
  specialControlType: Joi.string()
    .valid(...Object.values(SpecialControlType))
    .optional(),
  applicableSex: Joi.string()
    .valid(...Object.values(Sex))
    .optional(),
  barcode: Joi.string().optional(),
  ivaExempt: Joi.boolean().optional(),
  storageConditions: Joi.string().optional(),
  therapeuticIndications: Joi.string().optional(),
  contraindications: Joi.string().optional(),
  temperatureRequirements: Joi.string().optional(),
  priceRegulated: Joi.boolean().optional(),
  maxRegulatedPrice: Joi.number().min(0).optional(),
  requiresTraceability: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
  deletedAt: Joi.string().optional(),
  measurementMagnitude: Joi.string().optional(),
});

export const createProductCategorySchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  requiredFields: Joi.array().items(Joi.string()).optional(),
});

export const updateProductCategorySchema = createProductCategorySchema
  .fork(Object.keys(createProductCategorySchema.describe().keys), (schema) => schema.optional())
  .keys({
    companyId: Joi.forbidden(),
  });
