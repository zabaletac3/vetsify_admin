import { HttpException, HttpStatus } from '@nestjs/common';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class ApprovedState extends BaseState {
  readonly stateName = PurchaseRequestStatus.approved;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [
    PurchaseRequestStatus.stocked,
    PurchaseRequestStatus.partiallyStocked,
    PurchaseRequestStatus.closed,
  ];

  async validateTransition(context: StateContext): Promise<void> {
    // Estado terminal para ciertos flujos
    if (context.updateDto.status && !this.allowedTransitions.includes(context.updateDto.status)) {
      throw new HttpException(
        'The purchase request has already been approved.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await super.validateTransition(context);
  }

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;

    // Solo permite transiciones específicas desde approved
    return this.createResult(updateDto);
  }
}
