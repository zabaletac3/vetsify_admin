import { PaymentStatus } from '../enums/payment.enum';

interface PaymentStatusCalculationParams {
  pendingExecutionBalance: number;
  pendingApprovalBalance: number;
}

/**
 * Calcula el estado del pago después de una ejecución
 *
 * Reglas de negocio:
 * - Si no hay nada pendiente de ejecutar ni aprobar → EXECUTED
 * - Si no hay nada pendiente de ejecutar pero sí de aprobar → PARTIALLY_EXECUTED
 * - Si hay algo pendiente de ejecutar → APPROVED
 *
 * @param params - Parámetros para el cálculo
 * @returns El nuevo estado del pago
 */
export function calculatePaymentStatusAfterExecution(
  params: PaymentStatusCalculationParams,
): PaymentStatus {
  const { pendingExecutionBalance, pendingApprovalBalance = 0 } = params;

  // Caso 1: Todo ejecutado y aprobado
  if (pendingExecutionBalance <= 0 && pendingApprovalBalance <= 0) {
    return PaymentStatus.PAYMENT_EXECUTED;
  }

  // Caso 2: Todo ejecutado pero falta aprobar
  if (pendingExecutionBalance <= 0 && pendingApprovalBalance > 0) {
    return PaymentStatus.PARTIALLY_EXECUTED;
  }

  // Caso 3: Aún hay pendiente de ejecutar (pero ya está aprobado)
  return PaymentStatus.APPROVED_TOTAL;
}
