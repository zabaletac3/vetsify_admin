import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class RejectedHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.rejected);
    // Estado terminal - no permite transiciones
    this.allowedTransitions = [];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    const { userId } = context;

    // Construye el query para LLEGAR a rejected
    return this.buildUpdateQuery(PurchaseRequestStatus.rejected, {
      status: PurchaseRequestStatus.rejected,
      rejectedBy: userId,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Estado terminal - el factory ya valida que no hay transiciones permitidas
  }
}
