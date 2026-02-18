import { Types } from 'mongoose';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class PartiallyStockedState extends BaseState {
  readonly stateName = PurchaseRequestStatus.partiallyStocked;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [
    PurchaseRequestStatus.stocked,
    PurchaseRequestStatus.closed,
  ];

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto, userId } = context;
    const updatedData = { ...updateDto };

    if (updateDto.status === PurchaseRequestStatus.stocked) {
      updatedData.stockedBy = new Types.ObjectId(userId);
    }

    return this.createResult(updatedData);
  }
}
