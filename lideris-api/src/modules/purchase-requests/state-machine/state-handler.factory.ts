import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { BadRequestException, Injectable } from '@nestjs/common';

import { ApproveHandlerState } from './states/approve-handler.state';
import { CancelledHandlerState } from './states/cancelled-handler.state';
import { ClosedHandlerState } from './states/closed-handler.state';
import { ContractPendingHandlerState } from './states/contract-pending-handler.state';
import { CorrectionHandlerState } from './states/correction-handler.state';
import { NewHandlerState } from './states/new-handler.state';
import { OnReviewHandlerState } from './states/on-review-handler.state';
import { PartiallyApprovedHandlerState } from './states/partially-approved-handler.state';
import { PartiallyStockedHandlerState } from './states/partially-stocked-handler.state';
import { RejectedHandlerState } from './states/rejected-handler.state';
import { RequestReviewHandlerState } from './states/request-review-handler.state';
import { StockedHandlerState } from './states/stocked-handler.state';
import { StateHandlerInterface } from './interfaces/state-handler.interface';

@Injectable()
export class StateHandlerFactory {
  private stateMap: Map<PurchaseRequestStatus, StateHandlerInterface>;

  constructor() {
    this.stateMap = new Map<PurchaseRequestStatus, StateHandlerInterface>([
      [PurchaseRequestStatus.new, new NewHandlerState()],
      [PurchaseRequestStatus.onReview, new OnReviewHandlerState()],
      [PurchaseRequestStatus.approved, new ApproveHandlerState()],
      [PurchaseRequestStatus.partiallyApproved, new PartiallyApprovedHandlerState()],
      [PurchaseRequestStatus.rejected, new RejectedHandlerState()],
      [PurchaseRequestStatus.cancelled, new CancelledHandlerState()],
      [PurchaseRequestStatus.closed, new ClosedHandlerState()],
      [PurchaseRequestStatus.correction, new CorrectionHandlerState()],
      [PurchaseRequestStatus.stocked, new StockedHandlerState()],
      [PurchaseRequestStatus.partiallyStocked, new PartiallyStockedHandlerState()],
      [PurchaseRequestStatus.contractPending, new ContractPendingHandlerState()],
      [PurchaseRequestStatus.requestReview, new RequestReviewHandlerState()],
    ]);
  }

  getHandlerAndValidateTransition(
    currentStatus: PurchaseRequestStatus,
    targetStatus: PurchaseRequestStatus,
  ): StateHandlerInterface {
    // Obtener handler del estado ACTUAL
    const currentHandler = this.stateMap.get(currentStatus);

    if (!currentHandler) {
      throw new BadRequestException(`No handler found for current status: ${currentStatus}`);
    }

    const availableTransitions = currentHandler.getAvailableTransitions();

    if (!availableTransitions.includes(targetStatus)) {
      throw new BadRequestException(
        `Cannot transition from '${currentStatus}' to '${targetStatus}'.`,
      );
    }

    const targetHandler = this.stateMap.get(targetStatus);

    if (!targetHandler) {
      throw new BadRequestException(`No handler found for target status: ${targetStatus}`);
    }

    return targetHandler;
  }

  getHandler(status: PurchaseRequestStatus): StateHandlerInterface {
    const handler = this.stateMap.get(status);

    if (!handler) {
      throw new BadRequestException(`No handler found for status: ${status}`);
    }

    return handler;
  }
}
