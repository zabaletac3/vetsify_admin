import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdateQuery } from 'mongoose';

import { StateContextInterface } from './interfaces/state-context.interface';
import { StateHandlerInterface } from './interfaces/state-handler.interface';

export abstract class BaseHandlerState implements StateHandlerInterface {
  protected currentStatus: PurchaseRequestStatus;
  protected allowedTransitions: PurchaseRequestStatus[] = [];

  constructor(currentStatus: PurchaseRequestStatus) {
    this.currentStatus = currentStatus;
  }

  async validate(context: StateContextInterface): Promise<void> {}
  abstract handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>>;
  getAvailableTransitions(): PurchaseRequestStatus[] {
    return this.allowedTransitions;
  }
  protected buildUpdateQuery(
    targetStatus: PurchaseRequestStatus,
    overrides: Partial<PurchaseRequest>,
  ): UpdateQuery<PurchaseRequest> {
    return {
      status: targetStatus,
      updatedAt: new Date(),
      ...overrides,
    };
  }
}
