import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { Types } from 'mongoose';

export interface StateContextInterface {
  purchaseRequest: PurchaseRequest;
  userId: Types.ObjectId;
  targetStatus: PurchaseRequestStatus;
}
