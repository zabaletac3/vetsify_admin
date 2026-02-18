import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderReceptionType } from '@shared/enum/purchase-order.enum';
import { Types } from 'mongoose';

export class ReceptionPurchasingAssistantEventDto {
  @ApiProperty({ type: Types.ObjectId, required: true })
  purchaseOrderId: string;

  @ApiProperty({ type: Types.ObjectId, required: true })
  userId: string;

  @ApiProperty({ type: String, enum: PurchaseOrderReceptionType })
  typeReception: PurchaseOrderReceptionType;
}
