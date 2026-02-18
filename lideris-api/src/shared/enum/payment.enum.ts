export enum PaymentMethod {
  CASH = 'cash',
  CREDIT_CARD = 'creditCard',
  DEBIT_CARD = 'debitCard',
  BANK_TRANSFER = 'bankTransfer',
  DIGITAL_WALLET = 'digitalWallet',
  CHECK = 'check',
  CRYPTO = 'crypto',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  CANCELLED = 'cancelled',
}

export enum PaymentSources {
  BANCO_DE_BOGOTA = 'bancoDeBogota',
  BANCOLOMBIA = 'bancolombia',
  SERFINANZAS = 'serfinanzas',
  BANCO_AGRARIO = 'bancoAgrario',
  BBVA = 'bbva',
}
