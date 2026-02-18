import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class NewState extends BaseState {
  readonly stateName = PurchaseRequestStatus.new;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [
    PurchaseRequestStatus.onReview,
    PurchaseRequestStatus.cancelled,
    PurchaseRequestStatus.correction,
  ];

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;

    // Estado new permite actualización de datos básicos sin lógica especial
    return this.createResult(updateDto);
  }
}
