import * as Joi from 'joi';

export const createUserSchema = Joi.object({
  fullName: Joi.string().required(),
  phone: Joi.string().optional(),
  email: Joi.string().email().required(),
  password: Joi.string().required().min(6),
  isActive: Joi.boolean().optional(),
  permissions: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .required(),
    )
    .optional(),
  role: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  modulesAllowed: Joi.array().items(Joi.string().required()).optional(),
  salaryConfig: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  position: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  companies: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .required(),
    )
    .optional(),
  companySelected: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  hasTwoFactorAuth: Joi.boolean().optional(),
  userName: Joi.string().optional(),
  gender: Joi.string().optional(),
  profileImages: Joi.string().optional(),
});

export const registerUserSchema = Joi.object({
  fullName: Joi.string().required(),
  phone: Joi.string().optional(),
  email: Joi.string().email().required(),
  password: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
  permissions: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .required(),
    )
    .optional(),
  role: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  modulesAllowed: Joi.array().items(Joi.string().required()).optional(),
  salaryConfig: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  position: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  companies: Joi.array()
    .items(
      Joi.string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .required(),
    )
    .optional(),
});

export const updateUserSchema = createUserSchema
  .fork(Object.keys(createUserSchema.describe().keys), (schema) => schema.optional())
  .keys({
    addFavoriteApps: Joi.array()
      .items(
        Joi.object({
          companyId: Joi.string()
            .regex(/^[0-9a-fA-F]{24}$/)
            .required(),
          name: Joi.string().required(),
        }),
      )
      .optional(),
    removeFavoriteApps: Joi.array()
      .items(
        Joi.object({
          companyId: Joi.string()
            .regex(/^[0-9a-fA-F]{24}$/)
            .required(),
          name: Joi.string().required(),
        }),
      )
      .optional(),
  });

export const assignSalaryConfigToUserSchema = Joi.object({
  userId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  salaryConfigId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
});

export const assignPositionToUserSchema = Joi.object({
  userId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  positionId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
});

export const assignRoleToUserSchema = Joi.object({
  userId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  roleId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
});

export const changeEmailSchema = Joi.object({
  userId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  newEmail: Joi.string().email().required(),
});

export const changeUserPasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().required(),
  confirmNewPassword: Joi.string().required(),
});

export const changeEmailRequestSchema = Joi.object({
  userId: Joi.string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
  email: Joi.string().email().required(),
});
