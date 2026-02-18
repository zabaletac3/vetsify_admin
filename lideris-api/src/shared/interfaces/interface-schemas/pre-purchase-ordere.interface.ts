import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { Types } from 'mongoose';

export interface IPrePurchaseOrderItem {
  type: PurchaseItemType;
  idProduct: {
    _id: Types.ObjectId;
    name: string;
    description: string;
    lastPurchaseDate?: Date;
    lastPurchasePrice?: number;
    images?: string[];
  };
  idService: {
    _id: Types.ObjectId;
    name: string;
    description: string;
    lastPurchaseDate?: Date;
    lastPurchasePrice?: number;
    images?: string[];
  };
  quantity: number;
}
