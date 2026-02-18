export const MAIN_QUEUE = 'MAIN_QUEUE';

export enum JobType {
  // Purchase requests
  PURCHASE_REQUEST_APPROVED = 'purchase_request_approved',
  PURCHASE_REQUEST_REJECTED = 'purchase_request_rejected',
  PURCHASE_REQUEST_RETURNED_TO_CORRECTION = 'purchase_request_returned_to_correction',
  PURCHASE_REQUEST_REQUEST_REVIEW = 'purchase_request_review',
  PURCHASE_REQUEST_REQUEST_REVIEW_DONE = 'purchase_request_review_done',

  //Quotations
  QUOTATION_APPROVED = 'quotation_approved',

  // Pre purchase orders
  PRE_PURCHASE_ORDER_HISTORY = 'pre_purchase_order_history',
}
