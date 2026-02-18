import { Types } from 'mongoose';
import { LevelOfPriority } from '@shared/enum/generic.enum';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { IProduct } from './product-populate.interface';
import { IService } from './service-populate.interface';

export interface IPurchaseItem {
  type?: string;
  idService?: IService;
  idProduct?: IProduct;
  quantity: number;
  _id?: Types.ObjectId;
}

export interface IEvidence {
  type: 'video' | 'image' | 'url';
  fileUrl: string;
  description: string;
  timestamp: Date;
  _id?: Types.ObjectId;
}

export interface IPurchaseRequest {
  _id?: Types.ObjectId;
  company: Types.ObjectId;
  title: string;
  description: string;
  items: IPurchaseItem[];
  status: PurchaseRequestStatus;
  requestBy?: Types.ObjectId;
  department: Types.ObjectId;
  approvalsBy?: Types.ObjectId[];
  rejectionReason?: string;
  evidences?: IEvidence[];
  isUrgent?: boolean;
  priority?: LevelOfPriority;
  lastReasonRejection?: string;
  cancelledReason?: string;
  orderCreated?: boolean;
}
