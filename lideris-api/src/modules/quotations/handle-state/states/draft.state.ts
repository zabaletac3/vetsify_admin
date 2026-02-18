import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class DraftState extends BaseQuotationState {
  readonly stateName = QuotationStatus.DRAFT;

  protected readonly allowedTransitions: QuotationStatus[] = [
    QuotationStatus.PENDING,
    QuotationStatus.DELETED,
  ];

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;
    const updatedData: QuotationUpdateData = { ...updateDto };

    // No specific logic for draft transitions - just allow the update
    return this.createResult(updatedData);
  }
}
