import * as Joi from 'joi';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { PermissionAction } from '@shared/enum/permission.enum';

// Helper to validate MongoDB ObjectId
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

export const createRoleSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
  deletedAt: Joi.date().optional(),
});

export const updateRoleSchema = createRoleSchema.fork(
  Object.keys(createRoleSchema.describe().keys),
  (schema) => schema.optional(),
);

export const createPermissionSchema = Joi.object({
  companyId: Joi.string().pattern(objectIdPattern).optional(),
  action: Joi.string()
    .valid(...Object.values(PermissionAction))
    .required(),
  parentId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid parent ID format',
  }),
  description: Joi.string().optional(),
});

export const addOrRemovePermissionsToUserSchema = Joi.object({
  action: Joi.string()
    .valid(...Object.values(AddOrRemoveQuery))
    .required(),
  permissions: Joi.array().items(Joi.string().pattern(objectIdPattern)).required().messages({
    'string.pattern.base': 'Invalid permission ID format',
  }),
  userId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid user ID format',
  }),
});

export const addOrRemovePermissionsToPositionSchema = Joi.object({
  action: Joi.string()
    .valid(...Object.values(AddOrRemoveQuery))
    .required(),
  permissions: Joi.array().items(Joi.string().pattern(objectIdPattern)).required().messages({
    'string.pattern.base': 'Invalid permission ID format',
  }),
  positionId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid position ID format',
  }),
});

export const updatePermissionSchema = createPermissionSchema
  .fork(Object.keys(createPermissionSchema.describe().keys), (schema) => schema.optional())
  .append({
    parentId: Joi.forbidden(),
  });

export const createModulePermissionSchema = Joi.object({
  key: Joi.string().required(),
});

export const addOrRemovePermissionSchema = Joi.object({
  typeQuery: Joi.string()
    .valid('add', 'remove')
    // .valid(...Object.values(AddOrRemoveQuery))
    .required(),
  permissionId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid permission ID format',
  }),
  roleId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid role ID format',
  }),
});

export const addOrRemovePermissionToUserSchema = Joi.object({
  typeQuery: Joi.string()
    .valid(...Object.values(AddOrRemoveQuery))
    .required(),
  permissionId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid permission ID format',
  }),
  userId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid user ID format',
  }),
});

export const listUsersWithExceptionsDtoSchema = Joi.object({
  companyId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid company ID format',
  }),
  userId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid user ID format',
  }),
});

// ID parameter validation schema (for routes with :id)
export const idParamSchema = Joi.object({
  id: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid ID format',
  }),
});

export const listModulesByCompanyDtoSchema = Joi.object({
  companyId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Invalid company ID format',
  }),
  module: Joi.string().optional(),
});
