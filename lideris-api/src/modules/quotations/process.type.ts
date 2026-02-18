import { PrePurchaseOrder } from '@shared/schemas/pre-purchase-order.schema';

export interface AuditLog {
  _id: string;
  userId: string;
  date: string; // ISO Date
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  _id: string;
  userId: string;
  date: string; // ISO Date
  document: string; // URL
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  _id: string;
  name: string;
  typeIdentification: string;
  city: string;
  companyId: string;
  contactPhone: string;
  address: string;
  email: string;
  bankAccount: string;
  bankNumber: string;
  bankAccountType: 'savings' | 'current' | string;
  contactStatus: 'active' | 'inactive' | string;
  creditDays: number;
  balance: number;
  auditLogs: AuditLog[];
  documents: Document[];
  branches: any[]; // puedes tiparlo si conoces la estructura
  state: 'in_review' | 'approved' | 'rejected' | string;
  category: string[];
  creditQuota: boolean;
  typeSupplier: 'natural_person' | 'legal_entity' | string;
  identificationNumber: string;
  creditQuotaAmount: number;
  certificateBank: string;
  certificateRUT: string;
  createdAt: string;
  updatedAt: string;
  serial: string;
  __v: number;
}

export interface PurchaseItem {
  type: 'product' | 'service' | string;
  itemId: string;
  name: string;
  description?: string;
  unitPrice: number;
  quantity: number;
  subTotalPerItem: number;
  snapshotDate: string;
  taxRate: number;
}

export interface Summary {
  subtotal: number;
  totalDiscount: number;
  taxAmount: number;
  shippingCost: number;
  total: number;
}

export interface Quotations {
  _id: string;
  companyId: string;
  prePurchaseOrderId: string;
  supplierId: Supplier;
  status: 'approved' | 'pending' | 'rejected' | string;
  shippingCost: number;
  globalDiscountPercentage: number;
  additionalAgreements: string;
  observations: string;
  documentUrls: string[];
  items: PurchaseItem[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  serial: string;
  __v: number;
  paymentMethod: 'credit' | 'cash' | string;
  summary: Summary;
  approvalBy: string;
  approvalDate: string;
  taxStrategy: 'global' | 'per_item' | string;
  globalTaxRate: number;
}

export type PrePurchaseResponse = {
  _id: string;
  quotationIds: Quotations[];
};
