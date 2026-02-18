import { PurchaseRequestDashboardHistoryDto } from '@shared/dtos/purchase-request/purchase-request-dashboard.dto';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';

export interface IPurchaseRequestDashboard {
  purchaseRequestHistory: PurchaseRequest[];
  purchaseRequestApprovedHistory: PurchaseRequest[];
}

export interface IPurchaseRequestDashboardHistory {
  purchaseRequestHistory: PurchaseRequestDashboardHistoryDto[];
  purchaseRequestApprovedHistory: PurchaseRequestDashboardHistoryDto[];
}
