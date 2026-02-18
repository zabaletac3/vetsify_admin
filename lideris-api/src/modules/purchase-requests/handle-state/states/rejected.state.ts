import { HttpException, HttpStatus } from '@nestjs/common';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class RejectedState extends BaseState {
  readonly stateName = PurchaseRequestStatus.rejected;

  // Estado terminal - no permite transiciones
  protected readonly allowedTransitions: PurchaseRequestStatus[] = [];

  async validateTransition(context: StateContext): Promise<void> {
    if (context.updateDto.status) {
      throw new HttpException('Purchase request already rejected', HttpStatus.BAD_REQUEST);
    }
  }

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    // Solo permite actualizar datos no relacionados con estado
    const { status, ...dataWithoutStatus } = context.updateDto;

    return this.createResult(dataWithoutStatus);
  }
}
