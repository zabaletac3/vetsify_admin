import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';
import { BadRequestException } from '@nestjs/common';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class ApproveHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.approved);
    this.allowedTransitions = [
      PurchaseRequestStatus.contractPending,
      PurchaseRequestStatus.cancelled,
    ];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    const { userId } = context;

    return this.buildUpdateQuery(PurchaseRequestStatus.approved, {
      status: PurchaseRequestStatus.approved,
      approvedBy: userId,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    const { purchaseRequest } = context;

    const pendingItems = purchaseRequest?.items?.filter((item) => item.quantity > 0) || [];

    if (pendingItems.length === 0) {
      throw new BadRequestException('ALL_ITEMS_ARE_STOCKED');
    }

    if (purchaseRequest.status === PurchaseRequestStatus.approved) {
      throw new BadRequestException('Already approved');
    }
  }
}
