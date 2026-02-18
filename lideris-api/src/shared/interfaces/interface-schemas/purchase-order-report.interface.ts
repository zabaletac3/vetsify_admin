export interface CompanyInfoData {
  name: string;
  address: string;
  phone: string;
  nit: string;
  city: string;
  logoUrl?: string;
}

export interface DocumentMetadata {
  documentCode: string;
  version: string;
  issueDate: string;
  orderNumber: string;
  currentPage: number;
  totalPages: number;
  documentTitle: string;
}

export interface SupplierInfoData {
  nit: string;
  supplierName: string;
  contactPerson?: string;
  address: string;
  phone: string;
  city: string;
  requestingArea: string;
  cityDateTime: string;
}

export interface ProductItemData {
  itemCode: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  discount: number;
  subtotal: number;
  totalWithTax: number;
}

export interface PaymentConditionsData {
  paymentTerms: string;
  additionalDays?: string;
  deliveryDate: string;
  deliveryCity: string;
  deliveryAddress: string;
  observations: string;
  accountingCode: string;
}

export interface SummaryTotalsData {
  subtotal: number;
  discount: number;
  taxExemptAmount: number;
  taxableBase: number;
  taxPercentage: number;
  shippingCost: number;
  taxAmount: number;
  total: number;
}

export interface SignaturesData {
  preparedByName: string;
  preparedByLabel: string;
  approvedByName?: string;
  approvedByLabel: string;
}

export interface FooterData {
  legalText: string;
  dateLocale: string;
  includeGenerationDate: boolean;
}

export interface PurchaseOrderPdfData {
  company: CompanyInfoData;
  metadata: DocumentMetadata;
  supplier: SupplierInfoData;
  items: ProductItemData[];
  paymentConditions: PaymentConditionsData;
  summary: SummaryTotalsData;
  signatures: SignaturesData;
  footer: FooterData;
}

export interface PdfBuilderContext {
  page: any;
  doc: any;
  fonts: {
    regular: any;
    bold: any;
  };
  dimensions: {
    width: number;
    height: number;
  };
  margins: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
  currentY: number;
}

export interface ItemPdf {
  itemCode: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  discount: number;
}

export interface PurchaseOrderDTOPdf {
  logo: string;

  company: {
    name: string;
    address: string;
    phone: string;
    nit: string;
    city: string;
  };

  purchaseOrder: {
    serial: string;
    code: string;
    version: string;
    date: string;
    cityAndDate: string;
    paymentTerms: string;
    estimatedDelivery: string;
    deliveryAddress: string;
    observations: string;
    accountingCode: string;
  };

  supplier: {
    nit: string;
    name: string;
    contact: string;
    address: string;
    phone: string;
    area: string;
    city: string;
  };

  items: ItemPdf[];

  totals: {
    subtotal: string;
    discount: string;
    exemptTax: string;
    taxBase: string;
    taxAmount: string;
    totalAmount: string;
  };

  signatures: {
    elaborateBy: string;
    approvedBy: string;
  };

  todayDate: string;
}
