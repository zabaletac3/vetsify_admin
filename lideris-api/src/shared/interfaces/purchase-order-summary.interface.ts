import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';

export interface PurchaseOrderSummary {
  new: number;
  delayed: number;
  readyForApproval: number;
  rejected: number;
  total: number;
}

export interface StatusCount {
  _id: PurchaseOrderStatus;
  count: number;
}
