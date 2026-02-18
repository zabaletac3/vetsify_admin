import { HttpException, HttpStatus } from '@nestjs/common';
import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class DeletedState extends BaseQuotationState {
  readonly stateName = QuotationStatus.DELETED;

  protected readonly allowedTransitions: QuotationStatus[] = [
    // Estado terminal - no permite transiciones
  ];

  async validateTransition(_context: QuotationStateContext): Promise<void> {
    // No permitir ninguna transición desde estado deleted
    throw new HttpException('Cannot transition from deleted state', HttpStatus.BAD_REQUEST);
  }

  async handleTransition(_context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    // Este método nunca debería ejecutarse debido a validateTransition
    throw new HttpException('Deleted quotations cannot be modified', HttpStatus.BAD_REQUEST);
  }
}
