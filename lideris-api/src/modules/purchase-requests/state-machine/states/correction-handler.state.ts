import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { BaseHandlerState } from '../base-handler.state';
import { StateContextInterface } from '../interfaces/state-context.interface';

export class CorrectionHandlerState extends BaseHandlerState {
  constructor() {
    super(PurchaseRequestStatus.correction);
    this.allowedTransitions = [PurchaseRequestStatus.onReview, PurchaseRequestStatus.cancelled];
  }

  async handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>> {
    const { userId } = context;

    // Construye el query para LLEGAR a correction
    return this.buildUpdateQuery(PurchaseRequestStatus.correction, {
      status: PurchaseRequestStatus.correction,
      returnedToCorrectionBy: userId,
    });
  }

  async validate(context: StateContextInterface): Promise<void> {
    // Sin validaciones específicas para estado correction
  }
}
