import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class OnReviewHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.onReview);
    this.allowedTransitions = [
      PurchaseRequestStatus.approved,
      PurchaseRequestStatus.partiallyApproved,
      PurchaseRequestStatus.rejected,
      PurchaseRequestStatus.correction,
      PurchaseRequestStatus.cancelled,
      PurchaseRequestStatus.contractPending,
    ];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    // Construye el query para LLEGAR a onReview
    return this.buildUpdateQuery(PurchaseRequestStatus.onReview, {
      status: PurchaseRequestStatus.onReview,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas para llegar a onReview
  }
}
