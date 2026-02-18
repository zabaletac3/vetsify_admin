import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class NewHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.new);
    this.allowedTransitions = [
      PurchaseRequestStatus.onReview,
      PurchaseRequestStatus.cancelled,
      PurchaseRequestStatus.correction,
    ];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    // Construye el query para LLEGAR a new (estado inicial)
    return this.buildUpdateQuery(PurchaseRequestStatus.new, {
      status: PurchaseRequestStatus.new,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas para estado new
  }
}
