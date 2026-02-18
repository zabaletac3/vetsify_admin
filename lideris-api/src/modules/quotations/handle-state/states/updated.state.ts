import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class UpdatedState extends BaseQuotationState {
  readonly stateName = QuotationStatus.UPDATED;

  protected readonly allowedTransitions: QuotationStatus[] = [
    // Estado semi-terminal - permite ajustes menores pero no cambios de estado
  ];

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;
    const updatedData = { ...updateDto };

    // Solo permitir actualizaciones menores en estado updated
    return this.createResult(updatedData, undefined, ['preorder-quoation-updated']);
  }
}
