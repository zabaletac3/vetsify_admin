import { TypeIdentification, TypeSupplier } from '@shared/enum/supplier.enum';
import { ContactInformation } from '@shared/schemas/supplier/supplier-contact-information.schema';

export interface RutSchemaFields {
  name?: string;
  typeIdentification?: TypeIdentification;
  identificationNumber?: string;
  verificationDigit?: string; // Campo 6 "DV" — casilla independiente a la derecha del NIT
  address?: string;
  city?: string;
  contactPhone?: string;
  email?: string;
  website?: string;
  typeSupplier?: TypeSupplier;
  certificateRUT?: string;
  contactInformation?: ContactInformation[];
}

export interface RutActivity {
  code: string; // Código CIIU 4 dígitos (campo 46)
  name?: string; // Nombre de la actividad
  startDate?: string; // Fecha inicio (DD/MM/YYYY)
}

/** Código de responsabilidad DIAN (campo 53) con descripción opcional. */
export interface TaxResponsibility {
  code: string; // 2 dígitos (ej. "05", "48")
  name?: string; // Texto del RUT (ej. "Impuesto de renta - régimen ordinario")
}

export interface RutExtraFields {
  personType?: 'natural' | 'juridica';
  department?: string;
  municipality?: string;
  primaryActivity?: RutActivity;
  ciiuCode?: string; // = primaryActivity.code
  // Perfil fiscal para motor de retenciones
  taxRegime?: 'ordinary' | 'simple' | 'special' | 'not_applicable';
  declarantStatus?: 'declarant' | 'non_declarant' | 'unknown';
  isSelfRetainer?: boolean;
  isLargeContributor?: boolean;
  isRetentionExempt?: boolean; // derivado: true si taxRegime === 'simple'
  taxResponsibilities?: TaxResponsibility[]; // código + texto (ej. [{ code: "07", name: "Retención en la fuente..." }])
  rutStatus?: string;
  rutRegistrationDate?: string;
}

/** Objeto plano listo para enviar al endpoint de creación de proveedor (schemaFields + extraFields). */
export type SupplierSchemaFromRut = RutSchemaFields & RutExtraFields;

export interface RutExtractionResult {
  /** Objeto único con todos los campos listos para crear/actualizar supplier (schemaFields + extraFields). */
  schema: SupplierSchemaFromRut;
  schemaFields: RutSchemaFields;
  extraFields: RutExtraFields;
  confidence: number;
  warnings: string[];
  extractedAt: Date;
}

// Shape exacto que el LLM debe retornar en JSON
export interface LLMRutResponse {
  name?: string;
  typeIdentification?: string;
  identificationNumber?: string;
  verificationDigit?: string;
  address?: string;
  city?: string;
  department?: string;
  municipality?: string;
  contactPhone?: string;
  email?: string;
  website?: string;
  personType?: string;
  primaryActivity?: { code: string; name?: string; startDate?: string };
  taxResponsibilities?: { code: string; name?: string }[]; // código + texto del campo 53
  rutStatus?: string;
  rutRegistrationDate?: string;
  confidence: number;
  warnings: string[];
  corrections?: string[]; // campos corregidos por el agente validador
}
