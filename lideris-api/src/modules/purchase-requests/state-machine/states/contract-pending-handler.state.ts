import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class ContractPendingHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.contractPending);
    this.allowedTransitions = [
      PurchaseRequestStatus.approved,
      PurchaseRequestStatus.rejected,
      PurchaseRequestStatus.cancelled,
    ];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    // Construye el query para LLEGAR a contractPending
    return this.buildUpdateQuery(PurchaseRequestStatus.contractPending, {
      status: PurchaseRequestStatus.contractPending,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas adicionales
  }
}
