import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class ExpiredState extends BaseQuotationState {
  readonly stateName = QuotationStatus.EXPIRED;

  protected readonly allowedTransitions: QuotationStatus[] = [
    QuotationStatus.DELETED, // Solo se puede eliminar
  ];

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;
    const updatedData: QuotationUpdateData = { ...updateDto };

    // Solo permitir eliminación de cotizaciones expiradas
    return this.createResult(updatedData);
  }
}
