import * as Joi from 'joi';
import { ArrayFieldActionType, ArrayFieldType } from '@shared/enum/hierarchical-levels.enum';

const objectIdValidation = Joi.string()
  .regex(/^[0-9a-fA-F]{24}$/)
  .messages({
    'string.pattern.base': 'Must be a valid MongoDB ObjectId',
  });

export const createHierarchicalLevelSchema = Joi.object({
  name: Joi.string().required().min(3).max(100).trim().messages({
    'string.empty': 'Name is required',
    'string.min': 'Name must be at least 3 characters long',
    'string.max': 'Name must not exceed 100 characters',
    'any.required': 'Name is required',
  }),

  description: Joi.string().required().min(10).max(500).trim().messages({
    'string.empty': 'Description is required',
    'string.min': 'Description must be at least 10 characters long',
    'string.max': 'Description must not exceed 500 characters',
    'any.required': 'Description is required',
  }),

  order: Joi.number().integer().min(0).required().messages({
    'number.base': 'Order must be a number',
    'number.integer': 'Order must be an integer',
    'number.min': 'Order must be greater than or equal to 0',
    'any.required': 'Order is required',
  }),

  competencies: Joi.array()
    .items(
      Joi.string().min(3).max(200).trim().messages({
        'string.empty': 'Competency cannot be empty',
        'string.min': 'Competency must be at least 3 characters long',
        'string.max': 'Competency must not exceed 200 characters',
      }),
    )
    .min(1)
    .required()
    .messages({
      'array.base': 'Competencies must be an array',
      'array.min': 'At least one competency is required',
      'any.required': 'Competencies are required',
    }),

  responsibilities: Joi.array()
    .items(
      Joi.string().min(3).max(200).trim().messages({
        'string.empty': 'Responsibility cannot be empty',
        'string.min': 'Responsibility must be at least 3 characters long',
        'string.max': 'Responsibility must not exceed 200 characters',
      }),
    )
    .min(1)
    .required()
    .messages({
      'array.base': 'Responsibilities must be an array',
      'array.min': 'At least one responsibility is required',
      'any.required': 'Responsibilities are required',
    }),

  companyId: objectIdValidation.optional(),

  isActive: Joi.boolean().optional().default(true).messages({
    'boolean.base': 'isActive must be a boolean',
  }),
});

export const updateHierarchicalLevelSchema = Joi.object({
  name: Joi.string().min(3).max(100).trim().optional().messages({
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name must be at least 3 characters long',
    'string.max': 'Name must not exceed 100 characters',
  }),

  description: Joi.string().min(10).max(500).trim().optional().messages({
    'string.empty': 'Description cannot be empty',
    'string.min': 'Description must be at least 10 characters long',
    'string.max': 'Description must not exceed 500 characters',
  }),

  order: Joi.number().integer().min(0).optional().messages({
    'number.base': 'Order must be a number',
    'number.integer': 'Order must be an integer',
    'number.min': 'Order must be greater than or equal to 0',
  }),

  competencies: Joi.array()
    .items(
      Joi.string().min(3).max(200).trim().messages({
        'string.empty': 'Competency cannot be empty',
        'string.min': 'Competency must be at least 3 characters long',
        'string.max': 'Competency must not exceed 200 characters',
      }),
    )
    .min(1)
    .optional()
    .messages({
      'array.base': 'Competencies must be an array',
      'array.min': 'At least one competency is required if provided',
    }),

  responsibilities: Joi.array()
    .items(
      Joi.string().min(3).max(200).trim().messages({
        'string.empty': 'Responsibility cannot be empty',
        'string.min': 'Responsibility must be at least 3 characters long',
        'string.max': 'Responsibility must not exceed 200 characters',
      }),
    )
    .min(1)
    .optional()
    .messages({
      'array.base': 'Responsibilities must be an array',
      'array.min': 'At least one responsibility is required if provided',
    }),

  isActive: Joi.boolean().optional().messages({
    'boolean.base': 'isActive must be a boolean',
  }),
})
  .min(1)
  .messages({
    'object.min': 'At least one field must be provided for update',
  });

export const hierarchicalLevelIdParamSchema = Joi.object({
  id: objectIdValidation.required().messages({
    'any.required': 'Hierarchical level ID is required',
  }),
});

export const companyIdParamSchema = Joi.object({
  companyId: objectIdValidation.required().messages({
    'any.required': 'Company ID is required',
  }),
});

export const hierarchicalLevelByIdParamSchema = Joi.object({
  companyId: objectIdValidation.required().messages({
    'any.required': 'Company ID is required',
  }),
  id: objectIdValidation.required().messages({
    'any.required': 'Hierarchical level ID is required',
  }),
});

export const handleArrayFieldSchema = Joi.object({
  action: Joi.string()
    .valid(...Object.values(ArrayFieldActionType))
    .required()
    .messages({
      'any.required': 'Action is required',
      'any.only': `Action must be one of: ${Object.values(ArrayFieldActionType).join(', ')}`,
    }),

  field: Joi.string()
    .valid(...Object.values(ArrayFieldType))
    .required()
    .messages({
      'any.required': 'Field is required',
      'any.only': `Field must be one of: ${Object.values(ArrayFieldType).join(', ')}`,
    }),

  items: Joi.array()
    .items(
      Joi.string().min(3).max(200).trim().messages({
        'string.empty': 'Item cannot be empty',
        'string.min': 'Item must be at least 3 characters long',
        'string.max': 'Item must not exceed 200 characters',
      }),
    )
    .min(1)
    .when('action', {
      is: ArrayFieldActionType.ADD,
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    })
    .messages({
      'any.required': 'Items are required when action is "add"',
      'any.unknown': 'Items are not allowed when action is not "add"',
      'array.min': 'At least one item is required',
    }),

  itemToRemove: Joi.string()
    .min(3)
    .max(200)
    .trim()
    .when('action', {
      is: ArrayFieldActionType.REMOVE,
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    })
    .messages({
      'any.required': 'itemToRemove is required when action is "remove"',
      'any.unknown': 'itemToRemove is not allowed when action is not "remove"',
      'string.min': 'itemToRemove must be at least 3 characters long',
      'string.max': 'itemToRemove must not exceed 200 characters',
    }),

  oldItem: Joi.string()
    .min(3)
    .max(200)
    .trim()
    .when('action', {
      is: ArrayFieldActionType.UPDATE,
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    })
    .messages({
      'any.required': 'oldItem is required when action is "update"',
      'any.unknown': 'oldItem is not allowed when action is not "update"',
      'string.min': 'oldItem must be at least 3 characters long',
      'string.max': 'oldItem must not exceed 200 characters',
    }),

  newItem: Joi.string()
    .min(3)
    .max(200)
    .trim()
    .when('action', {
      is: ArrayFieldActionType.UPDATE,
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    })
    .messages({
      'any.required': 'newItem is required when action is "update"',
      'any.unknown': 'newItem is not allowed when action is not "update"',
      'string.min': 'newItem must be at least 3 characters long',
      'string.max': 'newItem must not exceed 200 characters',
    }),
});
