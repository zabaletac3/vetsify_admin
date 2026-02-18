import { FunctionActionType } from '@shared/dtos/companies/update-position.dto';
import { FrequencyType, PositionType } from '@shared/enum/position.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { BankAccount, BankAccountType } from '@shared/enum/supplier.enum';
import * as Joi from 'joi';

export const createCompanySchema = Joi.object({
  name: Joi.string().required().messages({
    'string.empty': 'Name is required',
    'any.required': 'Name is required',
  }),
  logo: Joi.string().uri().allow('').optional().messages({
    'string.uri': 'Logo must be a valid URL',
  }),
  nit: Joi.string().optional(),
  address: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
});

export const updateCompanySchema = createCompanySchema
  .fork(Object.keys(createCompanySchema.describe().keys), (schema) => schema.optional())
  .append({
    addApps: Joi.array().items(Joi.string()).optional(),
    removeApps: Joi.array().items(Joi.string()).optional(),
    addParents: Joi.array().items(Joi.string()).optional(),
    removeParents: Joi.array().items(Joi.string()).optional(),
    parentCompany: Joi.string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .optional()
      .hex()
      .length(24),
    addBankAccount: Joi.object({
      bankAccount: Joi.string()
        .valid(...Object.values(BankAccount))
        .required(),
      bankNumber: Joi.string().required(),
      bankAccountType: Joi.string()
        .valid(...Object.values(BankAccountType))
        .required(),
      certificateBank: Joi.string().optional(),
      documents: Joi.array()
        .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
        .optional(),
    }).optional(),
    removeBankAccount: Joi.string().optional(),
  });

export const companyIdSchema = Joi.object({
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.empty': 'Company ID is required',
      'any.required': 'Company ID is required',
    }),
});

export const CreatePositionSchema = Joi.object({
  name: Joi.string().required().min(3).max(100).messages({
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name should have at least 3 characters',
    'string.max': 'Name should not exceed 100 characters',
    'any.required': 'Name is required',
  }),
  description: Joi.string().optional().max(500).messages({
    'string.max': 'Description should not exceed 500 characters',
  }),
  departmentId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Department ID must be a valid MongoDB ObjectId',
      'string.length': 'Department ID must be 24 characters long',
    }),
  areaId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Area ID must be a valid MongoDB ObjectId',
      'string.length': 'Area ID must be 24 characters long',
    }),
  hierarchicalLevelId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Hierarchical level ID must be a valid MongoDB ObjectId',
      'any.required': 'Hierarchical level ID is required',
      'string.empty': 'Hierarchical level ID is required',
    }),
  positionType: Joi.string()
    .valid(...Object.values(PositionType))
    .optional(),
  reportsTo: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Reports to must be a valid MongoDB ObjectId',
      'string.length': 'Reports to must be 24 characters long',
    }),
  supervisedPositions: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  functions: Joi.array()
    .items(
      Joi.object({
        description: Joi.string().required(),
        frequency: Joi.string()
          .valid(...Object.values(FrequencyType))
          .required(),
      }),
    )
    .optional(),
});

export const UpdatePositionSchema = Joi.object({
  name: Joi.string().optional().min(3).max(100).messages({
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name should have at least 3 characters',
    'string.max': 'Name should not exceed 100 characters',
    'any.required': 'Name is required',
  }),
  description: Joi.string().optional().max(500).messages({
    'string.max': 'Description should not exceed 500 characters',
  }),
  departmentId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Department ID must be a valid MongoDB ObjectId',
      'string.length': 'Department ID must be 24 characters long',
    }),
  companyId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Company ID must be a valid MongoDB ObjectId',
      'string.length': 'Company ID must be 24 characters long',
      'any.required': 'Company ID is required',
    }),
  areaId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Area ID must be a valid MongoDB ObjectId',
      'string.length': 'Area ID must be 24 characters long',
    }),
  reportsTo: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Reports to must be a valid MongoDB ObjectId',
      'string.length': 'Reports to must be 24 characters long',
    }),
  addApps: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  removeApps: Joi.array()
    .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/))
    .optional(),
  positionType: Joi.string()
    .valid(...Object.values(PositionType))
    .optional(),
  hierarchicalLevelId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Hierarchical level ID must be a valid MongoDB ObjectId',
    }),
  handleFunction: Joi.object({
    action: Joi.string()
      .valid(...Object.values(FunctionActionType))
      .required()
      .messages({
        'any.required': 'Action is required',
        'any.only': 'Action must be add, remove, or update',
      }),
    function: Joi.object({
      description: Joi.string().required().messages({
        'string.empty': 'Function description cannot be empty',
        'any.required': 'Function description is required',
      }),
      frequency: Joi.string()
        .valid(...Object.values(FrequencyType))
        .required()
        .messages({
          'any.required': 'Frequency is required',
          'any.only': `Frequency must be one of: ${Object.values(FrequencyType).join(', ')}`,
        }),
    }).when('action', {
      is: Joi.valid(FunctionActionType.ADD, FunctionActionType.UPDATE),
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    functionId: Joi.string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .when('action', {
        is: Joi.valid(FunctionActionType.REMOVE, FunctionActionType.UPDATE),
        then: Joi.required(),
        otherwise: Joi.forbidden(),
      })
      .messages({
        'string.pattern.base': 'Function ID must be a valid MongoDB ObjectId',
        'any.required': 'Function ID is required for remove and update actions',
      }),
  }).optional(),
});

export const CreateDepartmentSchema = Joi.object({
  name: Joi.string().required().min(3).max(100).messages({
    'string.empty': 'Department name cannot be empty',
    'string.min': 'Department name should have at least 3 characters',
    'string.max': 'Department name should not exceed 100 characters',
    'any.required': 'Department name is required',
  }),
  description: Joi.string().optional().max(500).messages({
    'string.max': 'Description should not exceed 500 characters',
  }),
});

export const AddOrRemovePositionDepartmentSchema = Joi.object({
  typeQuery: Joi.string()
    .valid(...Object.values(AddOrRemoveQuery))
    .required()
    .messages({
      'any.required': 'Type query is required',
      'any.only': 'Type query must be either ADD or REMOVE',
    }),
  positionId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Position ID must be a valid MongoDB ObjectId',
      'string.length': 'Position ID must be 24 characters long',
      'any.required': 'Position ID is required',
    }),
  departmentId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required()
    .hex()
    .length(24)
    .messages({
      'string.hex': 'Department ID must be a valid MongoDB ObjectId',
      'string.length': 'Department ID must be 24 characters long',
      'any.required': 'Department ID is required',
    }),
});
