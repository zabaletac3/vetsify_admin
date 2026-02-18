import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { Types } from 'mongoose';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class RequestReviewState extends BaseState {
  readonly stateName = PurchaseRequestStatus.requestReview;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [PurchaseRequestStatus.approved];

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto, userId } = context;
    const updatedData = { ...updateDto, requestReviewBy: new Types.ObjectId(userId) };

    if (updateDto.status === PurchaseRequestStatus.approved) {
      updatedData.approvedBy = new Types.ObjectId(userId);

      return this.handleApproval(context);
    }

    return this.createResult(updatedData);
  }
}
