export enum Currency {
  USD = 'USD',
  EUR = 'EUR',
  COP = 'COP',
  CNY = 'CNY',
  VND = 'VND',
  CHF = 'CHF',
}

export enum EntityType {
  PURCHASE_REQUEST = 'PurchaseRequest',
  PURCHASE_ORDER = 'PurchaseOrder',
  USERS = 'User',
  DOCTOR = 'Doctor',
  PERMISSION = 'Permission',
  WEBHOOK = 'Webhook',
}

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
}

export enum MaritalStatus {
  SINGLE = 'single',
  MARRIED = 'married',
  DIVORCED = 'divorced',
  WIDOWED = 'widowed',
  SEPARATED = 'separated',
  COUPLE = 'couple',
}

export enum DocumentType {
  CC = 'CC',
  NIT = 'NIT',
  PASSPORT = 'PASSPORT',
  OTHER = 'OTHER',
}

export enum Area {
  ADMINISTRATIVE = 'administrative',
  SUPPORT = 'support',
  LOGISTIC = 'logistic',
  WELFARE = 'welfare',
}

export enum TypeQuery {
  addItems = 'addItems',
  deleteItems = 'deleteItems',
}

export enum LevelOfPriority {
  low = 'low',
  medium = 'medium',
  high = 'high',
}

export enum HistoryType {
  NEW = 'new',
  EDITION = 'edition',
  APPROVAL = 'approval',
  REJECTION = 'rejection',
  DELETION = 'deletion',
}

export enum HistoryStatus {
  ERROR = 'error',
  SUCCESS = 'success',
}

export enum HistoryEntityType {
  EMPLOYEE = 'employee',
  PRE_PURCHASE_ORDER = 'pre-purchase-order',
  PURCHASE_ORDER = 'purchase-order',
  QUOTATION = 'quotation',
}
