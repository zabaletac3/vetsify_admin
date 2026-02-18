export enum PaymentEventStatus {
  PENDING = 'pending',
  IN_PROCESS = 'in_process',
  PARTIALLY_PAID = 'partially_paid',
  PAID = 'paid',
  CANCELLED = 'cancelled',
}

export enum PurchaseOrderPaymentStatus {
  UNPAID = 'unpaid',
  PARTIALLY_PAID = 'partially_paid',
  FULLY_PAID = 'fully_paid',
}
