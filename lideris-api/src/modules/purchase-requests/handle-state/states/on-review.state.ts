import { Types } from 'mongoose';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { JobType } from '@shared/constants/queue.constants';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class OnReviewState extends BaseState {
  readonly stateName = PurchaseRequestStatus.onReview;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [
    PurchaseRequestStatus.approved,
    PurchaseRequestStatus.partiallyApproved,
    PurchaseRequestStatus.rejected,
    PurchaseRequestStatus.correction,
    PurchaseRequestStatus.cancelled,
    PurchaseRequestStatus.contractPending,
  ];

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto, userId } = context;
    const updatedData = { ...updateDto };
    let jobType: string | undefined;

    switch (updateDto.status) {
      case PurchaseRequestStatus.approved:
        return this.handleApproval(context);

      case PurchaseRequestStatus.partiallyApproved:
        updatedData.partiallyApprovedBy = new Types.ObjectId(userId);
        break;

      case PurchaseRequestStatus.rejected:
        updatedData.rejectedBy = new Types.ObjectId(userId);
        jobType = JobType.PURCHASE_REQUEST_REJECTED;
        break;

      case PurchaseRequestStatus.correction:
        updatedData.returnedToCorrectionBy = new Types.ObjectId(userId);
        jobType = JobType.PURCHASE_REQUEST_RETURNED_TO_CORRECTION;
        break;
    }

    return this.createResult(updatedData, jobType);
  }
}
