import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderQueryAction } from '@shared/enum/purchase-order-query-action.enum';

/**
 * DTO for unified purchase order query operations
 */
export class PurchaseOrderQueryHandle {
  @ApiProperty({
    type: String,
    enum: PurchaseOrderQueryAction,
    required: true,
    description: 'Query action to perform',
    example: 'delayed-orders-stats',
  })
  action: PurchaseOrderQueryAction;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Company ID (required for stats and orders queries)',
    example: '507f1f77bcf86cd799439011',
  })
  companyId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Purchase Order ID (only for specific order queries)',
    example: '507f1f77bcf86cd799439012',
  })
  purchaseOrderId?: string;
}
