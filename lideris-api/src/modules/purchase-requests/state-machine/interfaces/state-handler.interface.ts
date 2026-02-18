import { UpdateQuery } from 'mongoose';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { StateContextInterface } from './state-context.interface';

export interface StateHandlerInterface {
  validate(context: StateContextInterface): Promise<void>;
  handle(context: StateContextInterface): Promise<UpdateQuery<PurchaseRequest>>;
  getAvailableTransitions(): PurchaseRequestStatus[];
}
