import * as Joi from 'joi';
import {
  BankAccount,
  BankAccountType,
  ContactStatus,
  Department,
  Municipality,
  SupplierEmailType,
  SupplierStatus,
  TypeIdentification,
  TypePayment,
  TypeSupplier,
} from '@shared/enum/supplier.enum';
import { TypeQuery } from '@shared/enum/generic.enum';
import { PaymentMethod } from '@shared/enum/quotations.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

// Definición de ObjectId
const objectId = Joi.string().pattern(/^[0-9a-fA-F]{24}$/);

const bankInformationSchema = Joi.object({
  bankAccount: Joi.string()
    .valid(...Object.values(BankAccount))
    .required(),
  bankAccountType: Joi.string()
    .valid(...Object.values(BankAccountType))
    .required(),
  bankNumber: Joi.string().required(),
  certificateBank: Joi.string().optional(),
});

// Esquema de validación para ChangeSupplierCategoryDto
const changeSupplierCategoryDtoSchema = Joi.object({
  categoryId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  type: Joi.string()
    .valid(...Object.values(TypeQuery))
    .required(),
});

// Esquema de validación para AuditLogs
const auditLogsValidationSchema = Joi.object({
  _id: objectId.optional(),
  userId: objectId.required(),
  date: Joi.date(),
  note: Joi.string(),
});

// Esquema de validación para Documents
const documentsValidationSchema = Joi.object({
  _id: objectId.optional(),
  userId: objectId.required(),
  date: Joi.date(),
  document: Joi.string(),
  name: Joi.string(),
  description: Joi.string(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
});

// Esquema de validación para la creación de un Supplier
export const createSupplierSchema = Joi.object({
  name: Joi.string().required(),
  companyId: objectId.required(),
  city: Joi.string().optional(),
  contactPerson: Joi.string().optional(),
  contactPhone: Joi.string().optional(),
  address: Joi.string().optional(),
  supplierEmails: Joi.array()
    .items(
      Joi.object({
        email: Joi.string().email().required(),
        isPrimary: Joi.boolean().optional(),
        type: Joi.string()
          .valid(...Object.values(SupplierEmailType))
          .required(),
        active: Joi.boolean().optional(),
      }),
    )
    .optional(),
  website: Joi.string().optional(),
  bankAccount: Joi.string()
    .valid(...Object.values(BankAccount))
    .optional(),
  bankNumber: Joi.string().optional(),
  bankAccountType: Joi.string()
    .valid(...Object.values(BankAccountType))
    .optional(),
  expirationRelationDate: Joi.date().optional(),
  contractId: objectId.optional(),
  contactStatus: Joi.string()
    .valid(...Object.values(ContactStatus))
    .optional(),
  creditDays: Joi.number().min(0).optional(),
  balance: Joi.number().min(0).optional(),
  state: Joi.string()
    .valid(...Object.values(SupplierStatus))
    .optional(),
  auditLogs: Joi.array().items(auditLogsValidationSchema).optional(),
  documents: Joi.array().items(documentsValidationSchema).optional(),
  branches: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().optional(),
        address: Joi.string().required(),
        phone: Joi.string().optional(),
        department: Joi.string()
          .valid(...Object.values(Department))
          .optional(),
        municipality: Joi.string()
          .valid(...Object.values(Municipality))
          .optional(),
        email: Joi.string().email().optional(),
      }),
    )
    .optional(),
  typeIdentification: Joi.string()
    .valid(...Object.values(TypeIdentification))
    .optional(),
  typePayment: Joi.string()
    .valid(...Object.values(TypePayment))
    .optional(),
  paymentQuota: Joi.string().optional(),
  category: Joi.array()
    .items(
      Joi.string()
        .pattern(/^[0-9a-fA-F]{24}$/)
        .messages({
          'string.pattern.base': 'Category ID must be a valid ObjectId',
        }),
    )
    .optional(),
  creditQuota: Joi.boolean().optional(),
  typeSupplier: Joi.string()
    .valid(...Object.values(TypeSupplier))
    .optional(),
  identificationNumber: Joi.string().required(),
  creditQuotaAmount: Joi.number().min(0).optional(),
  certificateBank: Joi.string().optional(),
  certificateRUT: Joi.string().optional(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PaymentMethod))
    .optional(),
  contactInformation: Joi.array()
    .items(
      Joi.object({
        area: Joi.string().required(),
        city: Joi.string().optional(),
        address: Joi.string().optional(),
        email: Joi.string().email().optional(),
        extension: Joi.string().optional(),
        phone: Joi.string().optional(),
        isPrimary: Joi.boolean().optional(),
      }),
    )
    .optional(),
  verificationDigit: Joi.string().optional(),
  bankInformation: Joi.array()
    .items(bankInformationSchema)
    .unique('accountNumber')
    .messages({
      'array.unique': 'Bank account numbers must be unique',
    })
    .optional(),
});

// Esquema de validación para la búsqueda de un Supplier
export const findSupplierSchema = Joi.object({
  name: Joi.string().optional(),
  nit: Joi.string().optional(),
  contactPerson: Joi.string().optional(),
  contactPhone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  address: Joi.string().optional(),
  website: Joi.string().optional(),
  bankAccount: Joi.string()
    .valid(...Object.values(BankAccount))
    .optional(),
  bankNumber: Joi.string().optional(),
  bankAccountType: Joi.string()
    .valid(...Object.values(BankAccountType))
    .optional(),
  contractId: objectId.optional(),
  contactStatus: Joi.string()
    .valid(...Object.values(ContactStatus))
    .optional(),
  creditDays: Joi.number().min(0).optional(),
  balance: Joi.number().min(0).optional(),
  state: Joi.string()
    .valid(...Object.values(SupplierStatus))
    .optional(),
  branches: Joi.array().items(Joi.object({})).optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  typeIdentification: Joi.string()
    .valid(...Object.values(TypeIdentification))
    .optional(),
  typePayment: Joi.string()
    .valid(...Object.values(TypePayment))
    .optional(),
  paymentQuota: Joi.string().optional(),
  category: Joi.array().items(Joi.string().required()).optional(),
  creditQuota: Joi.boolean().optional(),
  city: Joi.string().optional(),
});

// Esquema de validación para la actualización de un Supplier
export const updateSupplierSchema = createSupplierSchema
  .fork(Object.keys(createSupplierSchema.describe().keys), (schema) => schema.optional())
  .append({
    updateSupplierEmail: Joi.object({
      oldEmail: Joi.string().required(),
      newEmail: Joi.object({
        email: Joi.string().optional(),
        type: Joi.string()
          .valid(...Object.values(SupplierEmailType))
          .optional(),
        isPrimary: Joi.boolean().optional(),
      }).optional(),
    }).optional(),
    updateContactInformation: Joi.object({
      oldEmail: Joi.string().optional(),
      newContactInformation: Joi.object({
        area: Joi.string().optional(),
        email: Joi.string().optional(),
        extensionNumber: Joi.string().optional(),
        city: Joi.string().optional(),
        address: Joi.string().optional(),
        phone: Joi.string().optional(),
        isPrimary: Joi.boolean().optional(),
      }).optional(),
    }).optional(),

    addOrRemoveContactInformation: Joi.object({
      action: Joi.string()
        .valid(...Object.values(AddOrRemoveQuery))
        .optional(),
      contactInformation: Joi.array()
        .items(
          Joi.object({
            area: Joi.string().optional(),
            extensionNumber: Joi.string().optional(),
            email: Joi.string().optional(),
            phone: Joi.string().optional(),
            city: Joi.string().optional(),
            address: Joi.string().optional(),
            isPrimary: Joi.boolean().optional(),
          }),
        )
        .optional(),
    }).optional(),

    addOrRemoveBankInformation: Joi.object({
      action: Joi.string()
        .valid(...Object.values(AddOrRemoveQuery))
        .optional(),
      bankInformation: Joi.array().items(bankInformationSchema).optional(),
    }).optional(),

    updateBankInformation: Joi.object({
      oldBankNumber: Joi.string().required(),
      newBankInformation: bankInformationSchema.optional(),
    }).optional(),
  });

const deleteAuditLogSchema = Joi.object({
  auditLogId: objectId.required(),
});

// Esquema de validación para respuestas de evaluación de proveedor
const respondSupplierEvaluationSchema = Joi.object({
  responses: Joi.array()
    .items(
      Joi.object({
        criterionId: objectId.required(),
        score: Joi.number().min(1).max(5).required(),
        comment: Joi.string().optional(),
      }),
    )
    .min(1)
    .required(),
  comments: Joi.string().optional(),
});

// Esquema de validación para iniciar evaluación de proveedor
const startSupplierEvaluationSchema = Joi.object({
  userId: objectId.optional(),
  initialComments: Joi.string().optional(),
});

// Esquema de validación para filtros de evaluaciones de proveedor
const supplierEvaluationsFiltersSchema = Joi.object({
  status: Joi.string().valid('active', 'archived', 'deleted').optional(),
  purchaseOrderId: Joi.string().optional(),
  purchaseOrderSerial: Joi.string().optional(),
  limit: Joi.number().min(1).max(100).default(10).optional(),
  skip: Joi.number().min(0).default(0).optional(),
});

// Esquema de validación para parámetros de ID de proveedor
const supplierIdSchema = Joi.object({
  id: objectId.required(),
});

// Esquema de validación para parámetros de evaluación de proveedor
const supplierEvaluationIdSchema = Joi.object({
  id: objectId.required(),
  evaluationId: objectId.required(),
});

// Exportación de esquemas individuales
export {
  auditLogsValidationSchema,
  documentsValidationSchema,
  changeSupplierCategoryDtoSchema,
  deleteAuditLogSchema,
  respondSupplierEvaluationSchema,
  startSupplierEvaluationSchema,
  supplierEvaluationsFiltersSchema,
  supplierIdSchema,
  supplierEvaluationIdSchema,
};
