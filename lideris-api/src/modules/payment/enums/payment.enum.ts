export enum PaymentStatus {
  // Estados iniciales - CEO
  PENDING = 'pending', // Pendiente de revisión y aprobación por CEO
  APPROVED_TOTAL = 'approved_total', // Aprobado para pago total
  APPROVED_PARTIAL = 'approved_partial', // Aprobado para pago parcial
  SCHEDULED = 'scheduled', // Programado con fecha específica

  // Estados de Contabilidad
  IN_ACCOUNTING_REVIEW = 'in_accounting_review', // En revisión por contador
  PENDING_TREASURY_PAYMENT = 'pending_treasury_payment', // Pendiente de pago por tesorería
  RETENTION_APPLIED = 'retention_applied', // Con retenciones aplicadas

  // Estados de Tesorería
  IN_BANK_VERIFICATION = 'in_bank_verification', // En verificación bancaria
  PAYMENT_EXECUTED = 'payment_executed', // Pago ejecutado
  PARTIALLY_EXECUTED = 'partially_executed', // Pago ejecutado parcialmente
  PAID = 'paid', // Pagado y confirmado
  PARTIALLY_PAID = 'partially_paid', // Pagado parcialmente

  // Estados de error o rechazo
  REJECTED = 'rejected', // Rechazado (bancario o interno)
  BANK_ERROR = 'bank_error', // Error bancario
  CANCELLED = 'cancelled', // Cancelado

  // Estados de auditoría
  IN_AUDIT = 'in_audit', // En auditoría
  COMPLETED = 'completed', // Completado y cerrado
}

export enum PaymentTransactionResult {
  SUCCESS = 'success',
  FAILED = 'failed',
}

/**
 * Tipo de pago según las condiciones
 */
export enum PaymentType {
  CASH = 'cash', // Contado
  CREDIT = 'credit', // Crédito
  ADVANCE = 'advance', // Anticipo
  PARTIAL = 'partial', // Parcial
  COUNTER_DELIVERY = 'counter_delivery', // Contraentrega
  DEFERRED = 'deferred', // Diferido
}

/**
 * Medio de pago disponible
 */
export enum PaymentMethodType {
  TRANSFER = 'transfer', // Transferencia bancaria
  CHECK = 'check', // Cheque
  DEPOSIT = 'deposit', // Consignación
  PSE = 'pse', // PSE
  CARD = 'card', // Tarjeta
  CASH = 'cash', // Efectivo
  APPLIED_ADVANCE = 'applied_advance', // Anticipo aplicado
}

/**
 * Tipos de retención fiscal
 */
export enum RetentionType {
  FUENTE = 'fuente', // Retención en la fuente
  IVA = 'iva', // Retención IVA
  ICA = 'ica', // Retención ICA (Industria y Comercio)
  CREE = 'cree', // Retención CREE
  OTHER = 'other', // Otra retención
}

/**
 * Prioridad del pago según el sistema de IA
 */
export enum PaymentPriority {
  CRITICAL = 'critical', // Crítico (vencido o proveedor crítico)
  HIGH = 'high', // Alta (próximo a vencer)
  MEDIUM = 'medium', // Media
  LOW = 'low', // Baja
  CONTRACTUAL = 'contractual', // Obligatorio por contrato
}

/**
 * Motivo de sugerencia del sistema de IA
 */
export enum PaymentSuggestionReason {
  OVERDUE = 'overdue', // Factura vencida
  EXPIRING_SOON = 'expiring_soon', // Vencimiento próximo
  SCHEDULED_PAYMENT = 'scheduled_payment', // Pago programado
  CRITICAL_SUPPLIER = 'critical_supplier', // Proveedor crítico
  CONTRACTUAL_OBLIGATION = 'contractual_obligation', // Obligatorio por contrato
  SERVICE_SUSPENSION_RISK = 'service_suspension_risk', // Riesgo de suspensión de servicio
}

/**
 * Tipo de gasto para clasificación interna
 */
export enum ExpenseType {
  OPERATIONAL = 'operational', // Operativo
  ADMINISTRATIVE = 'administrative', // Administrativo
  INVESTMENT = 'investment', // Inversión
  FINANCIAL = 'financial', // Financiero
  OTHER = 'other', // Otro
}

/**
 * Estado del documento fiscal del proveedor
 */
export enum FiscalDocumentStatus {
  VALID = 'valid', // Vigente
  EXPIRED = 'expired', // Vencido
  PENDING = 'pending', // Pendiente
  NOT_REQUIRED = 'not_required', // No requerido
}

/**
 * Tipo de evento en el historial de pagos
 */
export enum PaymentEventType {
  // === CREACIÓN ===
  CREATED = 'created', // Creación del pago

  // === CEO ===
  APPROVED = 'approved', // Aprobación total
  PARTIAL_APPROVED = 'partial_approved', // Aprobación parcial
  SCHEDULED = 'scheduled', // Programación
  RESCHEDULED = 'rescheduled', // Reprogramación
  REJECTED = 'rejected', // Rechazo
  CANCELLED = 'cancelled', // Cancelación

  // === CONTADOR ===
  SENT_TO_ACCOUNTING = 'sent_to_accounting', // Enviado a revisión contable
  RETENTION_APPLIED = 'retention_applied', // Aplicación de retención
  RETENTION_EDITED = 'retention_edited', // Edición de retención
  RETENTION_SKIPPED = 'retention_skipped', // Retención omitida
  PAYMENT_METHOD_SET = 'payment_method_set', // Método de pago establecido
  SENT_TO_TREASURY = 'sent_to_treasury', // Enviado a tesorería
  GROUPED = 'grouped', // Agrupado con otros pagos

  // === TESORERÍA ===
  PAYMENT_EXECUTED = 'payment_executed', // Ejecución del pago
  BANK_FILE_GENERATED = 'bank_file_generated', // Archivo bancario generado
  SUPPORT_UPLOADED = 'support_uploaded', // Carga de soporte
  BANK_VERIFICATION = 'bank_verification', // Verificación bancaria
  AUTO_VERIFIED = 'auto_verified', // Verificación automática
  VERIFIED = 'verified', // Verificado manualmente
  VERIFICATION_FAILED = 'verification_failed', // Verificación fallida
  PAID = 'paid', // Pago confirmado
  PARTIALLY_PAID = 'partially_paid', // Pago parcial confirmado
  BANK_ERROR = 'bank_error', // Error bancario
  PAYMENT_RETRY = 'payment_retry', // Reintento de pago

  // === ANTICIPOS ===
  ADVANCE_REGISTERED = 'advance_registered', // Anticipo registrado
  ADVANCE_APPLIED = 'advance_applied', // Anticipo aplicado

  // === OTROS ===
  INVOICE_LINKED = 'invoice_linked', // Relación con factura
  COMPLETED = 'completed', // Completado
  CORRECTED = 'corrected', // Corrección
  ANNULLED = 'annulled', // Anulación
  COMMENT_ADDED = 'comment_added', // Comentario agregado
  MODIFIED = 'modified', // Modificación
}

/**
 * Tipo de documento soporte
 */
export enum SupportDocumentType {
  INVOICE = 'invoice', // Factura
  PURCHASE_ORDER = 'purchase_order', // Orden de compra
  CONTRACT = 'contract', // Contrato
  QUOTATION = 'quotation', // Cotización
  DELIVERY_GUIDE = 'delivery_guide', // Guía de entrega
  BANK_RECEIPT = 'bank_receipt', // Comprobante bancario
  CHECK_IMAGE = 'check_image', // Imagen de cheque
  CASH_RECEIPT = 'cash_receipt', // Recibo de caja
  CARD_VOUCHER = 'card_voucher', // Voucher de tarjeta
  RUT = 'rut', // RUT del proveedor
  RUP = 'rup', // RUP del proveedor
  BANK_CERTIFICATE = 'bank_certificate', // Certificación bancaria
  OTHER = 'other', // Otro documento
}

/**
 * Estado del RUT/RUP del proveedor
 */
export enum TaxDocumentStatus {
  VALID = 'valid', // Vigente
  EXPIRED = 'expired', // Vencido
  NOT_PROVIDED = 'not_provided', // No proporcionado
}

/**
 * Tipo de beneficiario del pago
 */
export enum BeneficiaryType {
  SUPPLIER = 'supplier', // Proveedor
  EMPLOYEE = 'employee', // Empleado
  CONTRACTOR = 'contractor', // Contratista/Freelancer
  GOVERNMENT = 'government', // Entidad gubernamental
  FINANCIAL_ENTITY = 'financial_entity', // Entidad financiera
  OTHER = 'other', // Otro
}

/**
 * Tipo de identificación del beneficiario
 */
export enum IdentificationType {
  NIT = 'nit', // NIT (Colombia)
  CC = 'cc', // Cédula de ciudadanía
  CE = 'ce', // Cédula de extranjería
  PASSPORT = 'passport', // Pasaporte
  TI = 'ti', // Tarjeta de identidad
  OTHER = 'other', // Otro
}

/**
 * Tipo de origen del pago
 */
export enum PaymentOriginType {
  PURCHASE_ORDER = 'purchase_order', // Orden de compra
}

/**
 * Estado del documento soporte
 */
export enum DocumentStatus {
  GENERATED = 'generated', // Generado
  CANCELLED = 'cancelled', // Cancelado
  PAID = 'paid', // Pagado
}
