import { JobType } from '@shared/constants/queue.constants';

export type QuotationJobType = JobType.QUOTATION_APPROVED | JobType.PRE_PURCHASE_ORDER_HISTORY;

export type QuotationEventType =
  | 'quotation-approved'
  | 'quotation-rejected'
  | 'quotation-expired'
  | 'preorder-quoation-updated'
  | 'preorder-quoation-updated-status'
  | 'pre-purchase-order-history';
