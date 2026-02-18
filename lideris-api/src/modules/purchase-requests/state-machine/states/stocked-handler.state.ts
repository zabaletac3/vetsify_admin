import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class StockedHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.stocked);
    this.allowedTransitions = [PurchaseRequestStatus.closed];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    const { userId } = context;

    // Construye el query para LLEGAR a stocked
    return this.buildUpdateQuery(PurchaseRequestStatus.stocked, {
      status: PurchaseRequestStatus.stocked,
      stockedBy: userId,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas adicionales
  }
}
