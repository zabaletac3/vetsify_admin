/**
 * Functional categories of clinical formats
 */
export enum ClinicalFormatCategory {
  CONSENT = 'CONSENT',
  AUTHORIZATION = 'AUTHORIZATION',
  DISSENT = 'DISSENT',
  CARE_PLAN = 'CARE_PLAN',
  EQUIPMENT_DELIVERY = 'EQUIPMENT_DELIVERY',
  EXONERATION = 'EXONERATION',
  CLINICAL_HISTORY = 'CLINICAL_HISTORY',
  EVALUATION = 'EVALUATION',
  OTHER = 'OTHER',
}

/**
 * Clinical areas of the hospital
 */
export enum ClinicalArea {
  NURSING = 'NURSING',
  SURGERY = 'SURGERY',
  ICU = 'ICU',
  EMERGENCY = 'EMERGENCY',
  HOSPITALIZATION = 'HOSPITALIZATION',
  OUTPATIENT = 'OUTPATIENT',
  PEDIATRICS = 'PEDIATRICS',
  GYNECOLOGY = 'GYNECOLOGY',
  CARDIOLOGY = 'CARDIOLOGY',
  NEUROLOGY = 'NEUROLOGY',
  OTHER = 'OTHER',
}

/**
 * Format status
 */
export enum ClinicalFormatStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DEPRECATED = 'DEPRECATED',
}

/**
 * Roles that can sign documents
 */
export enum SignatureRole {
  DOCTOR = 'DOCTOR',
  NURSE = 'NURSE',
  PATIENT = 'PATIENT',
  COMPANION = 'COMPANION',
  WITNESS = 'WITNESS',
  ADMINISTRATIVE = 'ADMINISTRATIVE',
  TECHNICIAN = 'TECHNICIAN',
}

/**
 * Field types supported in formats
 */
export enum FieldType {
  TEXT = 'TEXT',
  TEXTAREA = 'TEXTAREA',
  NUMBER = 'NUMBER',
  CURRENCY = 'CURRENCY',
  PERCENT = 'PERCENT',
  DATE = 'DATE',
  TIME = 'TIME',
  DATETIME = 'DATETIME',
  SELECT = 'SELECT',
  RADIO = 'RADIO',
  CHECKBOX = 'CHECKBOX',
  SWITCH = 'SWITCH',
  TABLE = 'TABLE',
  ATTACHMENT = 'ATTACHMENT',
  PARAGRAPH = 'PARAGRAPH',
  RICHTEXT = 'RICHTEXT',
  SEPARATOR = 'SEPARATOR',
  CALCULATED = 'CALCULATED',
  SIGNATURE = 'SIGNATURE',
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
  IDENTIFICATION = 'IDENTIFICATION',
}

/**
 * Source entities for auto-fill
 */
export enum SourceEntity {
  DOCTOR = 'DOCTOR',
  NURSE = 'NURSE',
  PATIENT = 'PATIENT',
  COMPANION = 'COMPANION',
  SYSTEM = 'SYSTEM',
  HOSPITAL = 'HOSPITAL',
}

/**
 * Consent outcome
 */
export enum ConsentOutcome {
  ACCEPTED = 'ACCEPTED',
  REFUSED = 'REFUSED',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
}

/**
 * Change type in history
 */
export enum ChangeType {
  CREATED = 'CREATED',
  UPDATED = 'UPDATED',
  ACTIVATED = 'ACTIVATED',
  DEACTIVATED = 'DEACTIVATED',
  DEPRECATED = 'DEPRECATED',
  VERSION_CREATED = 'VERSION_CREATED',
}
