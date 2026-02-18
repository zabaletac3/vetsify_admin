import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class ClosedHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.closed);
    // Estado terminal - no permite transiciones
    this.allowedTransitions = [];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    // Construye el query para LLEGAR a closed
    return this.buildUpdateQuery(PurchaseRequestStatus.closed, {
      status: PurchaseRequestStatus.closed,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Estado terminal - el factory ya valida que no hay transiciones permitidas
  }
}
