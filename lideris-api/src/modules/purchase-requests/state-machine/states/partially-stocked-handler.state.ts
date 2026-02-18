import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class PartiallyStockedHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.partiallyStocked);
    this.allowedTransitions = [PurchaseRequestStatus.stocked, PurchaseRequestStatus.closed];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    // Construye el query para LLEGAR a partiallyStocked
    return this.buildUpdateQuery(PurchaseRequestStatus.partiallyStocked, {
      status: PurchaseRequestStatus.partiallyStocked,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas adicionales
  }
}
