export enum TaxStrategy {
  GLOBAL = 'global',
  PER_ITEM = 'per_item',
}

export enum PaymentMethod {
  CASH = 'cash',
  CREDIT_CARD = 'creditCard',
  DEBIT_CARD = 'debitCard',
  CREDIT = 'credit',
  TRANSFER = 'transfer',
  CONSIGNMENT = 'consignment',
  CHECK = 'check',
}

export enum ConditionPayment {
  FULL_PAYMENT_ADVANCE = 'fullPaymentAdvance',
  PARTIAL_PAYMENT_ON_DELIVERY = 'partialPaymentOnDelivery',
  PARTIAL_PAYMENT_AND_DEFERRED_BALANCE = 'partialPaymentAndDeferredBalance',
  FULL_PAYMENT_ON_DELIVERY = 'fullPaymentOnDelivery',
}

export enum PaymentType {
  CASH = 'cash',
  CREDIT = 'credit',
  CHECK = 'check',
  UNIQUE = 'unique',
  PERIODIC = 'periodic',
  PER_EVENT = 'per_event',
  INSTALLMENTS = 'installments',
}

export enum PaymentValueType {
  VARIABLE = 'variable',
  FIXED = 'fixed',
  CONSUMPTION_BASED = 'consumption_based',
}

export enum InstallementOption {
  FIXED = 'fixed',
  PERCENTAGE = 'percentage',
}

export enum PaymentFrecuency {
  WEEKLY = 'weekly',
  BIWEEKLY = 'biweekly',
  MONTHLY = 'monthly',
  BIMONTHLY = 'bimonthly',
  TRIMONTHLY = 'trimonthly',
  QUARTERLY = 'quarterly',
  SEMESTER = 'semester',
  ANNUAL = 'annual',
}

export enum QuotationStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  APPROVED = 'approved',
  PRE_APPROVED = 'pre_approved',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
  DELETED = 'deleted',
  UPDATED = 'updated',
  PARTIALLY_APPROVED = 'partially_approved',
  REQUEST_REVIEW = 'request_review',
  REQUEST_REVIEW_DONE = 'request_review_done',
}

export enum ItemType {
  PRODUCT = 'product',
  SERVICE = 'service',
}

export enum ItemModel {
  PRODUCT = 'Product',
  SERVICE = 'Service',
}
