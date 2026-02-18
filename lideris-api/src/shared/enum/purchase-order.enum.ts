export enum PurchaseOrderStatus {
  new = 'new',
  onReview = 'onReview',
  delayed = 'delayed',
  received = 'received',
  partiallyReceived = 'partiallyReceived',
  delivered = 'delivered',
  cancelled = 'cancelled',
  rejected = 'rejected',
  readyForApproval = 'readyForApproval',
  approved = 'approved',
  draft = 'draft',
  gestioned = 'gestioned',
}

export enum PurchaseOrderReceptionType {
  COMPLETED = 'completed',
  PARTIAL = 'partial',
  REJECTED = 'rejected',
}

export enum PurchaseOrderDeliveryAction {
  INIT_DELIVERY = 'init-delivery',
  COMPLETE_DELIVERY = 'complete-delivery',
  REJECT = 'reject',
  RESCHEDULE = 'reschedule',
  UPDATE_DELIVERY_OBSERVATIONS = 'update-delivery-observations',
}

export enum PurchaseOrderItemStatus {
  PENDING = 'pending',
  FULL_ACCEPTED = 'full-accepted',
  PARTIAL_ACCEPTED = 'partial-accepted',
  FULL_DELIVERED = 'full-delivered',
  PARTIAL_DELIVERED = 'partial-delivered',
  FULL_REJECTED = 'full-rejected',
  PARTIAL_REJECTED = 'partial-rejected',
  DELAYED = 'delayed',
}
