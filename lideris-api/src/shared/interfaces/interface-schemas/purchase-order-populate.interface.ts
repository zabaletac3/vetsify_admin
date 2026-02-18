import { Types } from 'mongoose';
import { Summary } from 'src/modules/quotations/process.type';

import { IPurchaseItem } from './purchase-request-populate.interface';

export interface IPurchaseOrderPopulate {
  _id?: Types.ObjectId;
  companyId: Types.ObjectId;
  purchaseRequestId?: Types.ObjectId;
  items: IPurchaseItem[];
  totalAmount?: number;
  taxes?: number;
  currency?: string;
  selectedSupplierId?: Types.ObjectId;
  status?: string;
  signatureBy?: Types.ObjectId[];
  paymentTerms?: string;
  orderDate?: Date;
  estimatedDelivery?: Date;
  isDelivered?: boolean;
  rejectionReason?: string;
  requiresAnalysis?: boolean;
  notes?: Types.ObjectId[];
  budgetAmount?: number;
  priority?: string;
  createdBy?: Types.ObjectId;
}

export type ContactInformation = {
  area: string;
  city: string;
  address: string;
  email: string;
  phone: string;
  isPrimary: boolean;
};

export type Supplier = {
  _id: string;
  name: string;
  contactInformation: ContactInformation[];
  identificationNumber: string;
};

export type Company = {
  _id: string;
  name: string;
  logo: string;
  address: string;
  nit: string;
  secondaryLogo: string;
  phone: string;
  city: string;
};

export type QuotationLean = {
  _id: string;
  summary: Summary;
};

export type ItemLean = {
  _id: string;
  name: string;
  type: string;
  description: string;
  companyId: string;
  categorySupplierIds: string[];
  requiresBatch: boolean;
  images: string[];
  urls: string[];
  requiresMedicalPrescription: boolean;
  hasSpecialControl: boolean;
  applicableSex: string;
  ivaExempt: boolean;
  priceRegulated: boolean;
  requiresTraceability: boolean;
  minStockLevel: number;
  isActive: boolean;
  deletedAt: null;
  lastPurchaseDate: string;
  lastPurchasePrice: number;
  inRevision: boolean;
  refCode: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
};

export type Item = {
  type: string;
  itemId: ItemLean;
  itemModel: 'Product' | 'Service';
  name: string;
  description: string;
  unitPrice: number;
  quantity: number;
  quantityPendingReceipt: number;
  quantityReceived: number;
  quantityPendingDelivery: number;
  quantityDelivered: number;
  taxRate: number;
  subTotalPerItem: number;
  snapshotDate: string;
  images: string[];
  status: string;
};

export type PurchaseOrderReport = {
  _id: string;
  companyId: Company;
  purchaseRequestId: string;
  quotationId: QuotationLean;
  items: Item[];
  totalAmount: number;
  additionalTermsAndConditions: string;
  taxes: number;
  currency: string;
  paymentMethod: string;
  paymentType: string;
  creditDays: number;
  paymentSupportDocuments: string[];
  selectedSupplierId: Supplier;
  status: string;
  signatureBy: string[];
  paymentTerms: string;
  orderDate: string;
  isDelivered: boolean;
  requiresAnalysis: boolean;
  notes: string[];
  priority: string;
  requestBy: string;
  createdBy: string;
  responsibleDepartment: string;
  areaId: string;
  history: string[];
  documentUrls: string[];
  delayCommunications: any[];
  deliveryEvidence: string[];
  selectedDeliveryItems: any[];
  receptionEvidence: string[];
  notificationsSupplierRequestSent: boolean;
  lastDeliveryOfItemsCompleted: boolean;
  deliveryItems: any[];
  receptionEvents: any[];
  createdAt: string;
  updatedAt: string;
  serial: string;
  estimatedDelivery?: Date;
  additionalObservations?: string;
  summary: {
    subtotal: number;
    totalDiscount: number;
    taxExemptAmount: number;
    taxableBase: number;
    taxAmount: number;
    taxRate?: number;
    shippingCost: number;
    total: number;
  };
  __v: number;
};
