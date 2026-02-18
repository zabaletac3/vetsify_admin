export enum BankAccountType {
  CHECKING = 'checking',
  SAVINGS = 'savings',
}

export enum ContactStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PENDING = 'pending',
}

export enum SupplierStatus {
  ACTIVE = 'active',
  IN_REVIEW = 'in_review',
  SUSPENDED = 'suspended',
  ELIMINATED = 'eliminated',
}

export enum TypeIdentification {
  CC = 'cc',
  NIT = 'nit',
  PASSPORT = 'passport',
  FOREIGNER = 'foreigner',
}

export enum TypePayment {
  CASH = 'cash',
  CREDIT = 'credit',
  DEBIT = 'debit',
}

export enum BankAccount {
  BANCO_DE_BOGOTA = 'BANCO DE BOGOTA',
  BANCO_DE_OCCIDENTE = 'BANCO DE OCCIDENTE',
  BANCO_DE_POPULAR = 'BANCO DE POPULAR',
  BANCO_DE_RAIZ = 'BANCO DE RAIZ',
  BANCO_DE_SANTANDER = 'BANCO DE SANTANDER',
  BANCO_BBVA = 'BANCO BBVA',
  BANCO_DAVIVIENDA = 'BANCO DAVIVIENDA',
  BANCO_FALABELLA = 'BANCO FALABELLA',
  BANCO_FRANCISCO_DE_PAULA = 'BANCO FRANCISCO DE PAULA',
  BANCO_GITEN = 'BANCO GITEN',
  BANCO_PICHINCHA = 'BANCO PICHINCHA',
}

export enum TypeSupplier {
  NATURAL_PERSON = 'natural_person',
  SELF_EMPLOYED = 'self_employed',
  LEGAL_ENTITY = 'legal_entity',
  GOVERNMENT_ENTITY = 'government_entity',
  NON_PROFIT_ORGANIZATION = 'non_profit_organization',
  FOREIGN_PROVIDER = 'foreign_provider',
  OTHER = 'other',
}

export enum Department {
  BOGOTA = 'BOGOTA',
  CUNDINAMARCA = 'CUNDINAMARCA',
  ANTIOQUIA = 'ANTIOQUIA',
  VALLE_DEL_CAUCA = 'VALLE DEL CAUCA',
  RISARALDA = 'RISARALDA',
  CAUCA = 'CAUCA',
  NARIÑO = 'NARIÑO',
  PUTUMAYO = 'PUTUMAYO',
  AMAZONAS = 'AMAZONAS',
  GALAPA = 'GALAPA',
  BARRANQUILLA = 'BARRANQUILLA',
  BUCARAMANGA = 'BUCARAMANGA',
  CALI = 'CALI',
  MEDELLIN = 'MEDELLIN',
}

export enum Municipality {
  VALLE_DEL_CAUCA = 'VALLE DEL CAUCA',
  RISARALDA = 'RISARALDA',
  CAUCA = 'CAUCA',
  NARIÑO = 'NARIÑO',
  PUTUMAYO = 'PUTUMAYO',
  AMAZONAS = 'AMAZONAS',
  GALAPA = 'GALAPA',
  BARRANQUILLA = 'BARRANQUILLA',
  BUCARAMANGA = 'BUCARAMANGA',
  CALI = 'CALI',
  MEDELLIN = 'MEDELLIN',
  BOGOTA = 'BOGOTA',
  CUNDINAMARCA = 'CUNDINAMARCA',
  ANTIOQUIA = 'ANTIOQUIA',
}

export enum SupplierEmailType {
  CONTACT = 'contact',
  BILLING = 'billing',
  SUPPORT = 'support',
  OTHER = 'other',
}

// ─── Perfil fiscal (retenciones) ─────────────────────────────────────────────

export enum PersonType {
  NATURAL = 'natural',
  JURIDICA = 'juridica',
}

export enum TaxRegime {
  ORDINARY = 'ordinary', // Régimen Ordinario
  SIMPLE = 'simple', // Régimen Simple de Tributación (RST)
  SPECIAL = 'special', // Régimen Especial (fundaciones, cooperativas)
  NOT_APPLICABLE = 'not_applicable',
}

export enum DeclarantStatus {
  DECLARANT = 'declarant', // Declarante de renta (resp. 14)
  NON_DECLARANT = 'non_declarant',
  UNKNOWN = 'unknown',
}
