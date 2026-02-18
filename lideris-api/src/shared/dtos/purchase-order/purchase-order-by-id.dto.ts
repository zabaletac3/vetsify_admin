import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrder } from '@shared/schemas/purchase-order.schema';

export class PurchaseOrderByIdDto extends PurchaseOrder {
  @ApiProperty({ type: Number, required: false })
  totalHistory?: number;

  @ApiProperty({ type: Number, required: false })
  totalHistoryPage?: number;

  @ApiProperty({ type: Number, required: false })
  totalItems?: number;

  @ApiProperty({ type: Number, required: false })
  totalItemsPage?: number;

  @ApiProperty({ type: Number, required: false })
  totalDocumentUrls?: number;

  @ApiProperty({ type: Number, required: false })
  totalDocumentUrlsPage?: number;

  @ApiProperty({ type: Number, required: false })
  totalPaymentEvents?: number;

  @ApiProperty({ type: Number, required: false })
  totalPaymentEventsPage?: number;
}
