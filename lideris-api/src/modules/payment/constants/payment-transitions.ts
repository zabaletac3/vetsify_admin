import { PaymentAction } from '../enums/payment-action.enum';
import { PaymentStatus } from '../enums/payment.enum';
// import { PaymentAction } from '../dto/handle-payment.dto';

export const ALLOWED_STATUS_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  // === CEO ===
  [PaymentStatus.PENDING]: [
    PaymentStatus.APPROVED_TOTAL,
    PaymentStatus.APPROVED_PARTIAL,
    PaymentStatus.REJECTED,
    PaymentStatus.CANCELLED,
    PaymentStatus.SCHEDULED,
  ],
  [PaymentStatus.APPROVED_TOTAL]: [
    PaymentStatus.SCHEDULED,
    PaymentStatus.IN_ACCOUNTING_REVIEW, // Directo a contador
    PaymentStatus.PENDING_TREASURY_PAYMENT, // Directo a tesorería (sin revisión contable)
    PaymentStatus.CANCELLED,
    PaymentStatus.PAYMENT_EXECUTED,
  ],
  [PaymentStatus.APPROVED_PARTIAL]: [
    PaymentStatus.APPROVED_PARTIAL, // Otra aprobación parcial
    PaymentStatus.APPROVED_TOTAL, // Cuando se aprueba el saldo restante
    PaymentStatus.SCHEDULED,
    PaymentStatus.IN_ACCOUNTING_REVIEW,
    PaymentStatus.PENDING_TREASURY_PAYMENT,
    PaymentStatus.CANCELLED,
  ],
  [PaymentStatus.SCHEDULED]: [
    PaymentStatus.SCHEDULED, // Reprogramación
    PaymentStatus.IN_ACCOUNTING_REVIEW,
    PaymentStatus.PENDING_TREASURY_PAYMENT, // Directo a tesorería
    PaymentStatus.CANCELLED,
  ],

  // === CONTADOR ===
  [PaymentStatus.IN_ACCOUNTING_REVIEW]: [
    PaymentStatus.RETENTION_APPLIED,
    PaymentStatus.PENDING_TREASURY_PAYMENT, // Sin retención (skip)
  ],
  [PaymentStatus.RETENTION_APPLIED]: [
    PaymentStatus.RETENTION_APPLIED, // Edición de retenciones
    PaymentStatus.PENDING_TREASURY_PAYMENT,
  ],

  // === TESORERÍA ===
  [PaymentStatus.PENDING_TREASURY_PAYMENT]: [
    PaymentStatus.PAYMENT_EXECUTED,
    PaymentStatus.IN_BANK_VERIFICATION, // Si requiere verificación previa
  ],
  [PaymentStatus.PAYMENT_EXECUTED]: [],
  [PaymentStatus.IN_BANK_VERIFICATION]: [
    PaymentStatus.PAID,
    PaymentStatus.PARTIALLY_PAID,
    PaymentStatus.BANK_ERROR,
  ],

  // === ESTADOS FINALES DE PAGO ===
  [PaymentStatus.PAID]: [PaymentStatus.COMPLETED, PaymentStatus.IN_AUDIT],
  [PaymentStatus.PARTIALLY_PAID]: [
    PaymentStatus.PENDING, // Nuevo ciclo para el saldo
    PaymentStatus.PAID, // Si se completa el pago
    PaymentStatus.IN_AUDIT,
  ],

  // === ERRORES Y CANCELACIÓN ===
  [PaymentStatus.REJECTED]: [],
  [PaymentStatus.BANK_ERROR]: [PaymentStatus.PENDING_TREASURY_PAYMENT], // Retry
  [PaymentStatus.CANCELLED]: [],

  // === AUDITORÍA ===
  [PaymentStatus.IN_AUDIT]: [PaymentStatus.COMPLETED],
  [PaymentStatus.COMPLETED]: [],
  [PaymentStatus.PARTIALLY_EXECUTED]: [PaymentStatus.PAYMENT_EXECUTED],
};

// ==========================================
// ACCIONES PERMITIDAS POR ESTADO
// ==========================================

/**
 * Define qué acciones se pueden ejecutar en cada estado
 */
export const ALLOWED_ACTIONS_BY_STATUS: Record<PaymentStatus, PaymentAction[]> = {
  // === CEO ===
  [PaymentStatus.PENDING]: [
    PaymentAction.APPROVE_TOTAL,
    PaymentAction.APPROVE_PARTIAL,
    PaymentAction.REJECT,
    PaymentAction.CANCEL,
    PaymentAction.REGISTER_ADVANCE,
    PaymentAction.SCHEDULE,
  ],
  [PaymentStatus.APPROVED_TOTAL]: [
    PaymentAction.SCHEDULE,
    PaymentAction.SEND_TO_ACCOUNTING,
    PaymentAction.SEND_TO_TREASURY,
    PaymentAction.CANCEL,
    PaymentAction.EXECUTE_PAYMENT,
  ],
  [PaymentStatus.APPROVED_PARTIAL]: [
    PaymentAction.APPROVE_PARTIAL,
    PaymentAction.APPROVE_TOTAL,
    PaymentAction.SCHEDULE,
    PaymentAction.SEND_TO_ACCOUNTING,
    PaymentAction.SEND_TO_TREASURY,
    PaymentAction.CANCEL,
  ],
  [PaymentStatus.SCHEDULED]: [PaymentAction.SEND_TO_TREASURY, PaymentAction.CANCEL],

  // === CONTADOR ===
  [PaymentStatus.IN_ACCOUNTING_REVIEW]: [
    PaymentAction.APPLY_RETENTION,
    PaymentAction.SKIP_RETENTION,
    PaymentAction.SET_PAYMENT_METHOD,
    PaymentAction.SEND_TO_TREASURY,
    PaymentAction.GROUP_PAYMENTS,
  ],
  [PaymentStatus.RETENTION_APPLIED]: [
    PaymentAction.EDIT_RETENTION,
    PaymentAction.SET_PAYMENT_METHOD,
    PaymentAction.SEND_TO_TREASURY,
    PaymentAction.GROUP_PAYMENTS,
  ],

  // === TESORERÍA ===
  [PaymentStatus.PENDING_TREASURY_PAYMENT]: [
    PaymentAction.EXECUTE_PAYMENT,
    PaymentAction.GENERATE_BANK_FILE,
    PaymentAction.GROUP_PAYMENTS,
    PaymentAction.APPLY_ADVANCE, // Aplicar anticipo
  ],
  [PaymentStatus.PAYMENT_EXECUTED]: [],
  [PaymentStatus.IN_BANK_VERIFICATION]: [
    PaymentAction.UPLOAD_SUPPORT,
    PaymentAction.VERIFY_PAYMENT,
    PaymentAction.AUTO_VERIFY_PAYMENT,
    PaymentAction.MARK_BANK_ERROR,
  ],

  // === ESTADOS FINALES DE PAGO ===
  [PaymentStatus.PAID]: [PaymentAction.UPLOAD_SUPPORT, PaymentAction.VERIFY_PAYMENT],
  [PaymentStatus.PARTIALLY_PAID]: [PaymentAction.UPLOAD_SUPPORT],

  // === ERRORES ===
  [PaymentStatus.BANK_ERROR]: [PaymentAction.RETRY_PAYMENT],

  // === ESTADOS TERMINALES ===
  [PaymentStatus.REJECTED]: [],
  [PaymentStatus.CANCELLED]: [],
  [PaymentStatus.IN_AUDIT]: [PaymentAction.VERIFY_PAYMENT],
  [PaymentStatus.COMPLETED]: [],
  [PaymentStatus.PARTIALLY_EXECUTED]: [],
};

// ==========================================
// HELPERS
// ==========================================

/**
 * Valida si una transición de estado es permitida
 */
export function canTransitionTo(
  currentStatus: PaymentStatus,
  targetStatus: PaymentStatus,
): boolean {
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];

  return allowed.includes(targetStatus);
}

/**
 * Valida si una acción está permitida en el estado actual
 */
export function canExecuteAction(currentStatus: PaymentStatus, action: PaymentAction): boolean {
  const allowed = ALLOWED_ACTIONS_BY_STATUS[currentStatus] || [];

  return allowed.includes(action);
}

/**
 * Obtiene las transiciones permitidas para un estado
 */
export function getAllowedTransitions(currentStatus: PaymentStatus): PaymentStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
}

/**
 * Obtiene las acciones permitidas para un estado
 */
export function getAllowedActions(currentStatus: PaymentStatus): PaymentAction[] {
  return ALLOWED_ACTIONS_BY_STATUS[currentStatus] || [];
}

// ==========================================
// ESTADOS POR ROL
// ==========================================

/**
 * Estados visibles para cada rol
 */
export const STATES_BY_ROLE = {
  CEO: [
    PaymentStatus.PENDING,
    PaymentStatus.APPROVED_TOTAL,
    PaymentStatus.APPROVED_PARTIAL,
    PaymentStatus.SCHEDULED,
    PaymentStatus.REJECTED,
    PaymentStatus.CANCELLED,
  ],
  CONTADOR: [
    PaymentStatus.APPROVED_TOTAL,
    PaymentStatus.APPROVED_PARTIAL,
    PaymentStatus.SCHEDULED,
    PaymentStatus.IN_ACCOUNTING_REVIEW,
    PaymentStatus.RETENTION_APPLIED,
    PaymentStatus.PENDING, // Solo si vence en ≤7 días
  ],
  TESORERO: [
    PaymentStatus.PENDING_TREASURY_PAYMENT,
    PaymentStatus.PAYMENT_EXECUTED,
    PaymentStatus.IN_BANK_VERIFICATION,
    PaymentStatus.PAID,
    PaymentStatus.PARTIALLY_PAID,
    PaymentStatus.BANK_ERROR,
  ],
  AUDITOR: [PaymentStatus.PAID, PaymentStatus.IN_AUDIT, PaymentStatus.COMPLETED],
};

/**
 * Acciones permitidas por rol
 */
export const ACTIONS_BY_ROLE = {
  CEO: [
    PaymentAction.APPROVE_TOTAL,
    PaymentAction.APPROVE_PARTIAL,
    PaymentAction.REJECT,
    PaymentAction.CANCEL,
    PaymentAction.SCHEDULE,
  ],
  CONTADOR: [
    PaymentAction.SEND_TO_ACCOUNTING,
    PaymentAction.APPLY_RETENTION,
    PaymentAction.EDIT_RETENTION,
    PaymentAction.SKIP_RETENTION,
    PaymentAction.SET_PAYMENT_METHOD,
    PaymentAction.SEND_TO_TREASURY,
    PaymentAction.GROUP_PAYMENTS,
    PaymentAction.REGISTER_ADVANCE,
  ],
  TESORERO: [
    PaymentAction.EXECUTE_PAYMENT,
    PaymentAction.GENERATE_BANK_FILE,
    PaymentAction.UPLOAD_SUPPORT,
    PaymentAction.VERIFY_PAYMENT,
    PaymentAction.AUTO_VERIFY_PAYMENT,
    PaymentAction.MARK_BANK_ERROR,
    PaymentAction.RETRY_PAYMENT,
    PaymentAction.APPLY_ADVANCE,
  ],
  AUDITOR: [PaymentAction.VERIFY_PAYMENT],
};
