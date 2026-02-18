import * as Joi from 'joi';
import { DocumentType, Gender, MaritalStatus } from '@shared/enum/generic.enum';
import { EmployeeStatusAction } from '@shared/dtos/users/handle-employee-status';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { ProfileImageActionType } from '@shared/dtos/users/update-employee.dto';

const documentTypeValidation = Joi.string().valid(...Object.values(DocumentType));
const genderValidation = Joi.string().valid(...Object.values(Gender));
const maritalStatusValidation = Joi.string().valid(...Object.values(MaritalStatus));
const objectIdValidation = Joi.string().regex(/^[0-9a-fA-F]{24}$/);

export const createEmployeeSchema = Joi.object({
  name: Joi.string().required(),
  lastName: Joi.string().required(),
  documentType: documentTypeValidation.required(),
  documentNumber: Joi.string().required(),
  birthDate: Joi.date().required(),
  gender: genderValidation.required(),
  maritalStatus: maritalStatusValidation.required(),
  position: objectIdValidation.required(),
  company: objectIdValidation.required(),
  department: objectIdValidation.required(),
  area: objectIdValidation.required(),
  hiringDate: Joi.date().required(),
  email: Joi.string().email().required(),
  phone: Joi.string().required(),
  secondaryPhone: Joi.string().optional(),
  address: Joi.string().required(),
  city: Joi.string().required(),
  country: Joi.string().required(),
  region: Joi.string().optional(),
  documents: Joi.array().items(objectIdValidation).optional(),
  profileImages: Joi.array().items(Joi.string()).optional(),
});

export const updateEmployeeSchema = Joi.object({
  name: Joi.string().optional(),
  lastName: Joi.string().optional(),
  documentType: documentTypeValidation.optional(),
  documentNumber: Joi.string().optional(),
  birthDate: Joi.date().optional(),
  gender: genderValidation.optional(),
  maritalStatus: maritalStatusValidation.optional(),
  hiringDate: Joi.date().optional(),
  email: Joi.string().optional(),
  phone: Joi.string().optional(),
  secondaryPhone: Joi.string().optional(),
  address: Joi.string().optional(),
  city: Joi.string().optional(),
  country: Joi.string().optional(),
  region: Joi.string().optional(),
  addOrRemoveDocuments: Joi.array()
    .items(
      Joi.object().keys({
        action: Joi.string()
          .valid(...Object.values(AddOrRemoveQuery))
          .required(),
        documentIds: Joi.array().items(objectIdValidation).required(),
      }),
    )
    .optional(),
  handleProfileImages: Joi.object({
    action: Joi.string()
      .valid(...Object.values(ProfileImageActionType))
      .required(),
    imageUrl: Joi.string().required(),
    oldImageUrl: Joi.string()
      .when('action', {
        is: ProfileImageActionType.REPLACE,
        then: Joi.string().required(),
        otherwise: Joi.forbidden(),
      })
      .messages({
        'any.required': 'oldImageUrl is required when action is "replace"',
        'any.unknown': 'oldImageUrl is not allowed when action is not "replace"',
      }),
  }).optional(),
  handlePosition: Joi.object({
    action: Joi.string()
      .valid(...Object.values(ProfileImageActionType))
      .required(),
    positionId: objectIdValidation.required(),
    oldPositionId: objectIdValidation
      .optional()
      .when('action', {
        is: ProfileImageActionType.REPLACE,
        then: objectIdValidation.required(),
        otherwise: objectIdValidation.forbidden(),
      })
      .messages({
        'any.required': 'oldPositionId is required when action is "replace"',
        'any.unknown': 'oldPositionId is not allowed when action is not "replace"',
      }),
  }).optional(),
  departmentId: objectIdValidation.optional(),
  areaId: objectIdValidation.optional(),
});

export const handleEmployeeStatusSchema = Joi.object({
  action: Joi.string()
    .valid(...Object.values(EmployeeStatusAction))
    .required(),
  justification: Joi.string().required(),
  documents: Joi.array().items(objectIdValidation).optional(),
});
