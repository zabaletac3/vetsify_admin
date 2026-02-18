import { PrePurchaseOrder } from '@shared/schemas/pre-purchase-order.schema';

export class PrePurchaseOrderByIdDto extends PrePurchaseOrder {
  totalItems: number;
  totalItemsPage: number;
  totalHistory: number;
  totalHistoryPage: number;
  totalDocuments: number;
  totalDocumentsPage: number;
}
