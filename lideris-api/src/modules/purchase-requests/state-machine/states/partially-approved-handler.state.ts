import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class PartiallyApprovedHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.partiallyApproved);
    this.allowedTransitions = [
      PurchaseRequestStatus.approved,
      PurchaseRequestStatus.rejected,
      PurchaseRequestStatus.correction,
      PurchaseRequestStatus.cancelled,
      PurchaseRequestStatus.stocked,
      PurchaseRequestStatus.partiallyStocked,
    ];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    const { userId } = context;

    // Construye el query para LLEGAR a partiallyApproved
    return this.buildUpdateQuery(PurchaseRequestStatus.partiallyApproved, {
      status: PurchaseRequestStatus.partiallyApproved,
      partiallyApprovedBy: userId,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas para llegar a partiallyApproved
  }
}
