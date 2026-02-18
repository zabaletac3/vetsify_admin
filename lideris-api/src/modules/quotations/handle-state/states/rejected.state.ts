import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class RejectedState extends BaseQuotationState {
  readonly stateName = QuotationStatus.REJECTED;

  protected readonly allowedTransitions: QuotationStatus[] = [
    QuotationStatus.PENDING, // Posibilidad de re-evaluación
    QuotationStatus.DELETED,
  ];

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;
    const updatedData: QuotationUpdateData = { ...updateDto };

    // Transición a pending limpia los campos de rechazo
    if (updateDto.status === QuotationStatus.PENDING) {
      if (!updatedData.$unset) updatedData.$unset = {};
      updatedData.$unset.rejectionReason = '';
      updatedData.$unset.rejectionBy = '';
      updatedData.$unset.rejectionDate = '';
    }

    return this.createResult(updatedData, undefined, ['preorder-quoation-updated-status']);
  }
}
