import { Types } from 'mongoose';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class ContractPendingState extends BaseState {
  readonly stateName = PurchaseRequestStatus.contractPending;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [
    PurchaseRequestStatus.approved,
    PurchaseRequestStatus.rejected,
    PurchaseRequestStatus.cancelled,
  ];

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto, userId } = context;
    const updatedData = { ...updateDto };

    if (updateDto.status === PurchaseRequestStatus.approved) {
      updatedData.approvedBy = new Types.ObjectId(userId);
    }

    if (updateDto.status === PurchaseRequestStatus.rejected) {
      updatedData.rejectedBy = new Types.ObjectId(userId);
    }

    return this.createResult(updatedData);
  }
}
