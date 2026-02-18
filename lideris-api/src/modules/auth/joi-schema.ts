import { Gender } from '@shared/enum/generic.enum';
import * as Joi from 'joi';

const registerUserValidationSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().optional(),
  fullName: Joi.string(),
  companyId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  address: Joi.string().optional(),
  neighborhood: Joi.string().optional(),
  municipality: Joi.string().optional(),
  documentNumber: Joi.string().optional(),
  area: Joi.string().optional(),
  phoneNumber: Joi.string().optional(),
  birthDate: Joi.date(),
  nationality: Joi.string(),
  profileImages: Joi.array().items(Joi.string()).optional(),
  otpCode: Joi.string().optional(),
  otpExpireAt: Joi.string().optional(),
  operatorTypeId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional(),
  machineIds: Joi.array()
    .items(
      Joi.string()
        .pattern(/^[0-9a-fA-F]{24}$/)
        .optional(),
    )
    .optional(),
  allowNotifications: Joi.boolean(),
  role: Joi.array().items(
    Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .optional(),
  ),
  active: Joi.boolean(),
  deletedAt: Joi.date().optional(),
  plantIds: Joi.array()
    .items(
      Joi.string()
        .pattern(/^[0-9a-fA-F]{24}$/)
        .optional(),
    )
    .optional(),
  hasTwoFactorAuth: Joi.boolean().optional(),
  userName: Joi.string().optional(),
  gender: Joi.string()
    .valid(...Object.values(Gender))
    .optional(),
});

const loginUserValidationSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const loginTwoFactorValidationSchema = Joi.object({
  otpCode: Joi.string().required(),
  token: Joi.string().required(),
});

const loginWithGoogleValidationSchema = Joi.object({
  idToken: Joi.string(),
});

const recoveryPasswordRequestValidationSchema = Joi.object({
  email: Joi.string().email(),
});

// const changePasswordValidationSchema = Joi.object({
//   email: Joi.string().email(),
//   password: Joi.string().required(),
//   otpCode: Joi.string().required(),
// });

const changePasswordValidationSchema = Joi.object({
  email: Joi.string().email(),
  password: Joi.string().required(),
  confirmPassword: Joi.string().required().valid(Joi.ref('password')).messages({
    'any.only': 'Passwords do not match',
  }),
  otpCode: Joi.string().required(),
});

const changePasswordRequestValidationSchema = Joi.object({
  email: Joi.string().email().required(),
  actualPassword: Joi.string().required(),
  newPassword: Joi.string().required(),
  confirmNewPassword: Joi.string().required().valid(Joi.ref('newPassword')).messages({
    'any.only': 'NEW PASSWORD AND CONFIRM NEW PASSWORD DO NOT MATCH',
  }),
});

const verificationOtpValidationSchema = Joi.object({
  otpCode: Joi.string().required(),
  email: Joi.string().email().required(),
});

export {
  registerUserValidationSchema,
  loginUserValidationSchema,
  recoveryPasswordRequestValidationSchema,
  changePasswordValidationSchema,
  loginTwoFactorValidationSchema,
  loginWithGoogleValidationSchema,
  verificationOtpValidationSchema,
  changePasswordRequestValidationSchema,
};
