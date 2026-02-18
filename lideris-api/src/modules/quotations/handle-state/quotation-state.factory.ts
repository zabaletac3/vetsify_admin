import { Injectable } from '@nestjs/common';
import { QuotationStatus } from '@shared/enum/quotations.enum';

import { IQuotationStateHandler } from './interfaces/quotation-state-handler.interface';
import {
  DraftState,
  PendingState,
  ApprovedState,
  RejectedState,
  ExpiredState,
  DeletedState,
  UpdatedState,
  PartiallyApprovedState,
} from './states';

@Injectable()
export class QuotationStateFactory {
  private readonly stateMap: Map<QuotationStatus, IQuotationStateHandler>;

  constructor() {
    this.stateMap = new Map<QuotationStatus, IQuotationStateHandler>([
      [QuotationStatus.DRAFT, new DraftState()],
      [QuotationStatus.PENDING, new PendingState()],
      [QuotationStatus.APPROVED, new ApprovedState()],
      [QuotationStatus.REJECTED, new RejectedState()],
      [QuotationStatus.EXPIRED, new ExpiredState()],
      [QuotationStatus.DELETED, new DeletedState()],
      [QuotationStatus.UPDATED, new UpdatedState()],
      [QuotationStatus.PARTIALLY_APPROVED, new PartiallyApprovedState()],
    ]);
  }

  /**
   * Obtiene el handler de estado correspondiente
   */
  getStateHandler(status: QuotationStatus): IQuotationStateHandler {
    const handler = this.stateMap.get(status);

    if (!handler) {
      throw new Error(`No state handler found for status: ${status}`);
    }

    return handler;
  }

  /**
   * Registra un nuevo estado dinámicamente
   * Útil para extender con nuevos estados sin modificar el factory
   */
  registerState(status: QuotationStatus, handler: IQuotationStateHandler): void {
    this.stateMap.set(status, handler);
  }

  /**
   * Obtiene todos los estados registrados
   */
  getAllStates(): QuotationStatus[] {
    return Array.from(this.stateMap.keys());
  }
}
