import { HttpException, HttpStatus } from '@nestjs/common';
import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  IQuotationStateHandler,
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

export abstract class BaseQuotationState implements IQuotationStateHandler {
  abstract readonly stateName: QuotationStatus;
  protected abstract readonly allowedTransitions: QuotationStatus[];

  getAllowedTransitions(): QuotationStatus[] {
    return this.allowedTransitions;
  }

  canTransitionTo(newStatus: QuotationStatus): boolean {
    return this.allowedTransitions.includes(newStatus);
  }

  async validateTransition(context: QuotationStateContext): Promise<void> {
    const { quotation, updateDto } = context;

    // Validación común: no permitir cambios si está eliminada
    if (quotation.status === QuotationStatus.DELETED) {
      throw new HttpException('Cannot modify deleted quotation', HttpStatus.BAD_REQUEST);
    }

    // Validar que el nuevo estado sea permitido
    if (updateDto.status && !this.canTransitionTo(updateDto.status)) {
      throw new HttpException(
        `Cannot transition from '${this.stateName}' to '${updateDto.status}'`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  abstract handleTransition(
    context: QuotationStateContext,
  ): Promise<QuotationStateTransitionResult>;

  /**
   * Método helper para crear el resultado de transición
   */
  protected createResult(
    updatedData: QuotationUpdateData,
    jobType?: string,
    events?: string[],
  ): QuotationStateTransitionResult {
    return {
      success: true,
      updatedData,
      shouldDispatchJob: !!jobType,
      jobType,
      shouldEmitEvents: !!events?.length,
      events,
    };
  }
}
