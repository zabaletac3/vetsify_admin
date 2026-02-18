import { Types } from 'mongoose';
import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class PartiallyApprovedState extends BaseQuotationState {
  readonly stateName = QuotationStatus.PARTIALLY_APPROVED;

  protected readonly allowedTransitions: QuotationStatus[] = [
    QuotationStatus.APPROVED, // Completar la aprobación
    QuotationStatus.REJECTED, // Rechazar completamente
    QuotationStatus.UPDATED, // Ajustes menores
  ];

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto, userId } = context;
    const updatedData: QuotationUpdateData = { ...updateDto };
    let events: string[] | undefined;

    switch (updateDto.status) {
      case QuotationStatus.APPROVED:
        // Completar la aprobación - heredar lógica del estado pending
        updatedData.approvalDate = new Date();
        updatedData.approvalBy = new Types.ObjectId(userId);
        events = ['quotation-approved', 'preorder-quoation-updated-status'];
        break;

      case QuotationStatus.REJECTED:
        updatedData.rejectionDate = new Date();
        updatedData.rejectionBy = new Types.ObjectId(userId);
        events = ['quotation-rejected', 'preorder-quoation-updated-status'];
        break;
    }

    return this.createResult(updatedData, undefined, events);
  }
}
