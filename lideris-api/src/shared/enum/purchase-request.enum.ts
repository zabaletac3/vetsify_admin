export enum PurchaseRequestStatus {
  new = 'new',
  approved = 'approved',
  partiallyApproved = 'partiallyApproved',
  rejected = 'rejected',
  onReview = 'onReview',
  cancelled = 'cancelled',
  closed = 'closed',
  correction = 'correction',
  stocked = 'stocked',
  partiallyStocked = 'partiallyStocked',
  contractPending = 'contractPending',
  requestReview = 'requestReview',
}

export enum PurchaseItemType {
  service = 'service',
  product = 'product',
}
