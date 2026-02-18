import { Injectable } from '@nestjs/common';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { IStateHandler } from './interfaces/state-handler.interface';
import {
  NewState,
  OnReviewState,
  ApprovedState,
  PartiallyApprovedState,
  RejectedState,
  CorrectionState,
  StockedState,
  PartiallyStockedState,
  CancelledState,
  ClosedState,
  ContractPendingState,
} from './states';
import { RequestReviewState } from './states/request-review.state';

@Injectable()
export class PurchaseRequestStateFactory {
  private readonly stateMap: Map<PurchaseRequestStatus, IStateHandler>;

  constructor() {
    this.stateMap = new Map<PurchaseRequestStatus, IStateHandler>([
      [PurchaseRequestStatus.new, new NewState()],
      [PurchaseRequestStatus.onReview, new OnReviewState()],
      [PurchaseRequestStatus.approved, new ApprovedState()],
      [PurchaseRequestStatus.partiallyApproved, new PartiallyApprovedState()],
      [PurchaseRequestStatus.rejected, new RejectedState()],
      [PurchaseRequestStatus.correction, new CorrectionState()],
      [PurchaseRequestStatus.stocked, new StockedState()],
      [PurchaseRequestStatus.partiallyStocked, new PartiallyStockedState()],
      [PurchaseRequestStatus.cancelled, new CancelledState()],
      [PurchaseRequestStatus.closed, new ClosedState()],
      [PurchaseRequestStatus.contractPending, new ContractPendingState()],
      [PurchaseRequestStatus.requestReview, new RequestReviewState()],
    ]);
  }

  /**
   * Get state handler
   */
  getStateHandler(status: PurchaseRequestStatus): IStateHandler {
    const handler = this.stateMap.get(status);

    if (!handler) {
      throw new Error(`No state handler found for status: ${status}`);
    }

    return handler;
  }

  /**
   * Register a new state dynamically
   * Useful to extend with new states without modifying the factory
   */
  registerState(status: PurchaseRequestStatus, handler: IStateHandler): void {
    this.stateMap.set(status, handler);
  }

  /**
   * Get all states
   */
  getAllStates(): PurchaseRequestStatus[] {
    return Array.from(this.stateMap.keys());
  }
}
