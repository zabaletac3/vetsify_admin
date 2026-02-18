// ============================================================
// ENUMS - Retention module
// ============================================================

/**
 * Type of tax retention applied
 */
export enum RetentionTaxType {
  INCOME = 'INCOME', // Retención en la fuente (renta)
  VAT = 'VAT', // ReteIVA
  ICA = 'ICA', // ReteICA (municipal)
}

/**
 * Who the retention is applied to
 */
export enum TaxpayerCategory {
  NATURAL_PERSON = 'NATURAL_PERSON',
  LEGAL_ENTITY = 'LEGAL_ENTITY',
  BOTH = 'BOTH',
}

/**
 * Whether the taxpayer is required to file income tax returns
 */
export enum DeclarantStatus {
  DECLARANT = 'DECLARANT',
  NON_DECLARANT = 'NON_DECLARANT',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
}

/**
 * Rate unit — critical to distinguish retefuente (%) from reteica (per mil)
 */
export enum RateUnit {
  PERCENTAGE = 'PERCENTAGE', // Retefuente: 2.5 means 2.5%
  PER_MIL = 'PER_MIL', // ReteICA: 10 means 10‰
}

/**
 * ICA economic sector classification
 */
export enum IcaSector {
  INDUSTRIAL = 'INDUSTRIAL',
  COMMERCIAL = 'COMMERCIAL',
  SERVICES = 'SERVICES',
  FINANCIAL = 'FINANCIAL',
}

/**
 * Special rate type for concepts that use a tax table instead of a flat rate
 */
export enum SpecialRateType {
  FLAT = 'FLAT', // Fixed percentage
  TAX_TABLE = 'TAX_TABLE', // Uses Art. 383 ET table (salaries)
  CONDITIONAL = 'CONDITIONAL', // Rate depends on additional conditions
}
