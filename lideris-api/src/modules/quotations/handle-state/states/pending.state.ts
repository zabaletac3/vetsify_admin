import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { JobType } from '@shared/constants/queue.constants';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class PendingState extends BaseQuotationState {
  readonly stateName = QuotationStatus.PENDING;

  protected readonly allowedTransitions: QuotationStatus[] = [
    QuotationStatus.APPROVED,
    QuotationStatus.REJECTED,
    QuotationStatus.EXPIRED,
    QuotationStatus.DELETED,
  ];

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto, userId } = context;
    const updatedData: QuotationUpdateData = { ...updateDto };
    let jobType: string | undefined;
    let events: string[] | undefined;

    switch (updateDto.status) {
      case QuotationStatus.APPROVED:
        if (!updateDto.justificationForApproval) {
          throw new BadRequestException('JUSTIFICATION_FOR_APPROVAL_IS_REQUIRED');
        }

        updatedData.approvalDate = new Date();
        updatedData.approvalBy = new Types.ObjectId(userId);

        // Limpiar campos de rechazo
        if (!updatedData.$unset) updatedData.$unset = {};
        updatedData.$unset.rejectionReason = '';
        updatedData.$unset.rejectionBy = '';
        updatedData.$unset.rejectionDate = '';

        jobType = JobType.QUOTATION_APPROVED;
        events = ['quotation-approved', 'preorder-quoation-updated-status'];
        break;

      case QuotationStatus.REJECTED:
        if (!updateDto.rejectionReason) {
          throw new BadRequestException('REJECTION_REASON_IS_REQUIRED');
        }

        updatedData.rejectionDate = new Date();
        updatedData.rejectionBy = new Types.ObjectId(userId);

        events = ['quotation-rejected', 'preorder-quoation-updated-status'];
        break;

      case QuotationStatus.EXPIRED:
        // No additional validation needed for expiration
        events = ['quotation-expired'];
        break;
    }

    return this.createResult(updatedData, jobType, events);
  }
}
