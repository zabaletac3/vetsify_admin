import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class RequestReviewHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.requestReview);
    this.allowedTransitions = [PurchaseRequestStatus.approved];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    const { userId } = context;

    // Construye el query para LLEGAR a requestReview
    return this.buildUpdateQuery(PurchaseRequestStatus.requestReview, {
      status: PurchaseRequestStatus.requestReview,
      requestReviewBy: userId,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas para llegar a requestReview
  }
}
