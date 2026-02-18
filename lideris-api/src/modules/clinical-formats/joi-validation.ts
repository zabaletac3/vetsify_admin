import * as Joi from 'joi';
import {
  ClinicalFormatCategory,
  ClinicalArea,
  ClinicalFormatStatus,
  SignatureRole,
  SourceEntity,
} from '@shared/enum/clinical-format.enum';

export const createClinicalFormatSchema = Joi.object({
  code: Joi.string().required().messages({
    'string.empty': 'Code is required',
    'any.required': 'Code is required',
  }),
  name: Joi.string().required().messages({
    'string.empty': 'Name is required',
    'any.required': 'Name is required',
  }),
  description: Joi.string().optional().allow(''),
  category: Joi.string()
    .valid(...Object.values(ClinicalFormatCategory))
    .required()
    .messages({
      'any.only': 'Category must be one of: ' + Object.values(ClinicalFormatCategory).join(', '),
      'any.required': 'Category is required',
    }),
  area: Joi.string()
    .valid(...Object.values(ClinicalArea))
    .required()
    .messages({
      'any.only': 'Area must be one of: ' + Object.values(ClinicalArea).join(', '),
      'any.required': 'Area is required',
    }),
  plainText: Joi.string().optional().allow(''),
  params: Joi.array()
    .items(
      Joi.object({
        fromEntity: Joi.string()
          .valid(...Object.values(SourceEntity))
          .required(),
        name: Joi.string().required(),
        description: Joi.string().optional().allow(''),
        required: Joi.boolean().optional().default(false),
      }),
    )
    .optional()
    .default([]),
  mustSign: Joi.array()
    .items(Joi.string().valid(...Object.values(SignatureRole)))
    .optional()
    .default([]),
  signatures: Joi.array()
    .items(
      Joi.object({
        role: Joi.string()
          .valid(...Object.values(SignatureRole))
          .required(),
        key: Joi.string().required(),
        keyName: Joi.string().optional(),
        keyDocument: Joi.string().optional(),
        label: Joi.string().required(),
        required: Joi.boolean().optional().default(false),
        count: Joi.number().integer().min(1).optional().default(1),
      }),
    )
    .optional()
    .default([]),
  sections: Joi.array()
    .items(
      Joi.object({
        key: Joi.string().required(),
        title: Joi.string().required(),
        description: Joi.string().optional().allow(''),
        gridColumns: Joi.number().integer().min(1).optional(),
        collapsible: Joi.boolean().optional().default(false),
        fields: Joi.array().optional().default([]),
      }),
    )
    .optional()
    .default([]),
  textBlocks: Joi.array()
    .items(
      Joi.object({
        key: Joi.string().required(),
        format: Joi.string().valid('markdown', 'html', 'text').default('markdown'),
        body: Joi.string().required(),
      }),
    )
    .optional()
    .default([]),
  layout: Joi.object({
    logoUrl: Joi.string().uri().optional(),
    showPageNumbers: Joi.boolean().optional().default(true),
    pageOrientation: Joi.string().valid('portrait', 'landscape').optional().default('portrait'),
    pageSize: Joi.string().valid('A4', 'LETTER', 'LEGAL').optional().default('A4'),
    margins: Joi.object({
      top: Joi.number().min(0).required(),
      right: Joi.number().min(0).required(),
      bottom: Joi.number().min(0).required(),
      left: Joi.number().min(0).required(),
    }).optional(),
    watermark: Joi.string().optional().allow(null),
    theme: Joi.string().optional(),
  }).optional(),
  legal: Joi.object({
    lawRefs: Joi.array().items(Joi.string()).optional(),
    consentType: Joi.string().optional(),
    retentionYears: Joi.number().integer().min(0).optional(),
    requiresWitnessWhen: Joi.object({
      field: Joi.string().required(),
      eq: Joi.any().optional(),
    }).optional(),
    allowsWithdrawal: Joi.boolean().optional(),
    withdrawalNotes: Joi.string().optional().allow(''),
  }).optional(),
  status: Joi.string()
    .valid(...Object.values(ClinicalFormatStatus))
    .optional()
    .default(ClinicalFormatStatus.DRAFT),
  isActive: Joi.boolean().optional().default(true),
  effectiveFrom: Joi.date().iso().optional(),
  effectiveTo: Joi.date().iso().optional(),
  tags: Joi.array().items(Joi.string()).optional().default([]),
});

export const updateClinicalFormatSchema = createClinicalFormatSchema.fork(
  ['code', 'name', 'category', 'area'],
  (schema) => schema.optional(),
);

export const filterClinicalFormatSchema = Joi.object({
  text: Joi.string().optional().allow(''),
  category: Joi.string()
    .valid(...Object.values(ClinicalFormatCategory))
    .optional(),
  area: Joi.string()
    .valid(...Object.values(ClinicalArea))
    .optional(),
  status: Joi.string()
    .valid(...Object.values(ClinicalFormatStatus))
    .optional(),
  isActive: Joi.boolean().optional(),
  tags: Joi.string().optional().allow(''),
});

export const createClinicalFormatResponseSchema = Joi.object({
  eventNumber: Joi.string().required(),
  fullName: Joi.string().required(),
  documentType: Joi.string().required(),
  documentNumber: Joi.string().required(),
  admissionNumber: Joi.string().optional(),
  admissionType: Joi.string().valid('U', 'H').optional(),
  formatId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  code: Joi.string().required(),
  name: Joi.string().required(),
  description: Joi.string().optional().allow(''),
  category: Joi.string().optional().default(''),
  area: Joi.string().optional().default(''),
  schemaVersion: Joi.number().optional().default(1),
  version: Joi.number().optional().default(1),
  plainText: Joi.string().optional().allow(''),
  signatures: Joi.array()
    .items(
      Joi.object({
        role: Joi.string()
          .valid(...Object.values(SignatureRole))
          .required(),
        key: Joi.string().required(),
        keyName: Joi.string().optional(),
        keyDocument: Joi.string().optional(),
        label: Joi.string().required(),
        required: Joi.boolean().optional().default(false),
        count: Joi.number().integer().min(1).optional().default(1),
      }),
    )
    .required()
    .default([]),
  response: Joi.array()
    .items(
      Joi.object({
        key: Joi.string().required(),
        value: Joi.string().required(),
      }),
    )
    .required()
    .default([]),
  createdByUser: Joi.string().required(),
});

export const filterClinicalFormatResponseSchema = Joi.object({
  text: Joi.string().optional().allow(''),
  eventNumber: Joi.string().optional().allow(''),
  documentNumber: Joi.string().optional().allow(''),
  admissionNumber: Joi.string().optional().allow(''),
  createdByUser: Joi.string().optional().allow(''),
});
