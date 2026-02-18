// ─── Input: datos que llegan al job desde la cola ───

export interface WithholdingJobPayload {
  paymentId: string;
  purchaseOrderId: string;
  supplierId: string;
  companyId: string;
  /** Monto bruto del pago */
  grossAmount: number;
  /** IVA facturado (si viene en la factura) */
  vatAmount?: number;
  /** Descripción de los ítems / servicio */
  operationDescription: string;
  /** Tipo de operación inferido de la OC */
  operationType: OperationType;
  /** Quién disparó la creación */
  createdBy: string;
}

export type OperationType =
  | 'purchase'
  | 'service'
  | 'lease'
  | 'fees'
  | 'construction'
  | 'software'
  | 'other';

// ─── Datos del proveedor que necesitamos para la IA ───

export interface SupplierTaxProfile {
  name: string;
  identificationNumber: string;
  /** NIT | CC | CE | PASSPORT */
  identificationType: string;
  /** Código CIIU principal (si lo tiene) */
  ciiuCode?: string;
  /** natural | juridica */
  personType: 'natural' | 'juridica';
  /** declarant | non_declarant | unknown */
  declarantStatus: 'declarant' | 'non_declarant' | 'unknown';
  /** Municipio del proveedor */
  municipality?: string;
  /** Departamento */
  department?: string;
  /** ¿Es autorretenedor? */
  isSelfRetainer?: boolean;
  /** ¿Es gran contribuyente? */
  isLargeContributor?: boolean;
  /** ¿Está exento de retención? (régimen simple, etc.) */
  isRetentionExempt?: boolean;
}

// ─── Output: lo que devuelve la IA (schema para JSON) ───

export interface WithholdingLineItem {
  /** Código del concepto de BD (e.g. 'SERVICE_GENERAL_DEC', '302') */
  conceptCode: string;
  /** Nombre legible */
  conceptName: string;
  /** income | vat | ica */
  taxType: 'income' | 'vat' | 'ica';
  /** Base gravable */
  taxableBase: number;
  /** Tasa aplicada */
  appliedRate: number;
  /** percentage | per_mil */
  rateUnit: 'percentage' | 'per_mil';
  /** Monto calculado de retención */
  withheldAmount: number;
  /** Justificación breve */
  reasoning: string;
}

export interface AIWithholdingResponse {
  retentions: WithholdingLineItem[];
  totalWithheld: number;
  netPayable: number;
  confidence: number;
  warnings: string[];
}

// ─── Resultado final guardado en el Payment ───

export interface WithholdingCalculationRecord {
  items: WithholdingLineItem[];
  grossAmount: number;
  totalWithheld: number;
  netPayable: number;
  confidence: number;
  warnings: string[];
  modelUsed: string;
  calculatedAt: Date;
  /** 'pending_review' | 'approved' | 'rejected' */
  reviewStatus: 'pending_review' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: Date;
}
