import { HttpException, HttpStatus } from '@nestjs/common';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContext, StateTransitionResult } from '../interfaces/state-handler.interface';

import { BaseState } from './base.state';

export class StockedState extends BaseState {
  readonly stateName = PurchaseRequestStatus.stocked;

  protected readonly allowedTransitions: PurchaseRequestStatus[] = [PurchaseRequestStatus.closed];

  async validateTransition(context: StateContext): Promise<void> {
    if (context.updateDto.status === PurchaseRequestStatus.stocked) {
      throw new HttpException('PURCHASE_REQUEST_ALREADY_STOCKED', HttpStatus.BAD_REQUEST);
    }

    await super.validateTransition(context);
  }

  async handleTransition(context: StateContext): Promise<StateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;

    return this.createResult(updateDto);
  }
}
