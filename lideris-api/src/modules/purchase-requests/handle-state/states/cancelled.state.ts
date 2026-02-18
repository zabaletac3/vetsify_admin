import { HttpException, HttpStatus } from '@nestjs/common';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class CancelledState extends BaseState {
  readonly stateName = PurchaseRequestStatus.cancelled;

  // Estado terminal - no permite transiciones
  protected readonly allowedTransitions: PurchaseRequestStatus[] = [];

  async validateTransition(context: StateContext): Promise<void> {
    if (context.updateDto.status) {
      throw new HttpException(
        'The purchase request has already been cancelled.',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { status, ...dataWithoutStatus } = context.updateDto;

    return this.createResult(dataWithoutStatus);
  }
}
