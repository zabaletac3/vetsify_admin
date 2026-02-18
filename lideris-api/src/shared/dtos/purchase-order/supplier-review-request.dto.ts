import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class SupplierReviewRequestDto {
  @ApiProperty({
    type: String,
    required: true,
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
    description: 'Purchase order ID',
  })
  purchaseOrderId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    example: '60a9b3b3b3b3b3b3b3b3b3b4',
    description: 'Supplier ID to be reviewed',
  })
  supplierId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    example: 'El proveedor no cumple con los requisitos de calidad establecidos',
    description: 'Additional comments about the supplier review request',
  })
  comment?: string;
}
