import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class CorrectionState extends BaseState {
  readonly stateName = PurchaseRequestStatus.correction;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [
    PurchaseRequestStatus.onReview,
    PurchaseRequestStatus.cancelled,
  ];

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;

    // Permite edición completa del PR y envío a revisión nuevamente
    return this.createResult(updateDto);
  }
}
