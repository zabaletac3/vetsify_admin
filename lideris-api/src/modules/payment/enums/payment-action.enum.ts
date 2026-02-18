export enum PaymentAction {
  // === CEO ===
  APPROVE_TOTAL = 'approve_total', // Aprobar pago total
  APPROVE_PARTIAL = 'approve_partial', // Aprobar pago parcial
  SCHEDULE = 'schedule', // Programar fecha de pago
  REJECT = 'reject', // Rechazar pago
  CANCEL = 'cancel', // Cancelar pago
  // === CONTADOR ===
  SEND_TO_ACCOUNTING = 'send_to_accounting', // Enviar a revisión contable
  APPLY_RETENTION = 'apply_retention', // Aplicar retenciones
  EDIT_RETENTION = 'edit_retention', // Editar retenciones aplicadas
  SKIP_RETENTION = 'skip_retention', // Omitir retenciones
  SET_PAYMENT_METHOD = 'set_payment_method', // Establecer método de pago
  SEND_TO_TREASURY = 'send_to_treasury', // Enviar a tesorería
  GROUP_PAYMENTS = 'group_payments', // Agrupar pagos

  // === TESORERÍA ===
  EXECUTE_PAYMENT = 'execute_payment', // Ejecutar pago
  EXECUTE_PAYMENT_INDIVIDUAL = 'execute_payment_individual', // Ejecutar pago individual
  GENERATE_BANK_FILE = 'generate_bank_file', // Generar archivo bancario
  UPLOAD_SUPPORT = 'upload_support', // Cargar soporte bancario
  VERIFY_PAYMENT = 'verify_payment', // Verificar pago (manual)
  AUTO_VERIFY_PAYMENT = 'auto_verify_payment', // Verificar pago (automático)
  MARK_BANK_ERROR = 'mark_bank_error', // Marcar error bancario
  RETRY_PAYMENT = 'retry_payment', // Reintentar pago fallido
  MATCH_PAYMENT_WITH_AGENT = 'match_payment_with_agent', // Coincidir pago con agente

  // === ANTICIPOS ===
  REGISTER_ADVANCE = 'register_advance', // Registrar anticipo
  APPLY_ADVANCE = 'apply_advance', // Aplicar anticipo a factura
}
