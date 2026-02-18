import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderReceptionType } from '@shared/enum/purchase-order.enum';
import { ItemSnapshot } from '@shared/schemas/purchase-order.schema';
import { Types } from 'mongoose';

class ItemReceptionPurchaseOrder {
  @ApiProperty({ type: String, required: true })
  itemId: string;
  @ApiProperty({ type: Number, required: true })
  quantity: number;
}

export class CreateReceptionPurchaseOrderDto {
  @ApiProperty({ type: String, required: true, enum: PurchaseOrderReceptionType })
  typeReception: PurchaseOrderReceptionType;

  @ApiProperty({ type: Date, required: true })
  receptionDate: Date;

  @ApiProperty({ type: String, required: false })
  receptionNotes: string;

  @ApiProperty({ type: [ItemReceptionPurchaseOrder], required: false })
  items?: ItemReceptionPurchaseOrder[];

  @ApiProperty({ type: [Types.ObjectId], required: true })
  evidenceDocumentsIds: Types.ObjectId[];
}
