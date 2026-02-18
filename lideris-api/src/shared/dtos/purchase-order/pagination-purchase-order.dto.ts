import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import { LevelOfPriority } from '@shared/enum/generic.enum';
import { Types } from 'mongoose';

import PaginationDto from '../pagination.dto';

export default class PaginationPurchaseOrderDto extends PaginationDto {
  @ApiProperty({ type: String, required: false, example: new Types.ObjectId().toString() })
  companyId?: string;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId().toString() })
  areaId?: string;

  @ApiProperty({
    type: String,
    required: false,
    enum: PurchaseOrderStatus,
    example: PurchaseOrderStatus.new,
  })
  status?: PurchaseOrderStatus;

  @ApiProperty({
    type: String,
    required: false,
    example: '2025-01-01',
  })
  date?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'OC-1234ABC',
    description: 'Serial number of the purchase order',
  })
  serial?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: '507f1f77bcf86cd799439011',
    description: 'Selected supplier ID',
  })
  selectedSupplierId?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: '507f1f77bcf86cd799439011',
    description: 'User who created the purchase order',
  })
  createdBy?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: '507f1f77bcf86cd799439011',
    description: 'Responsible department ID',
  })
  responsibleDepartment?: string;

  @ApiProperty({
    type: String,
    required: false,
    enum: LevelOfPriority,
    example: LevelOfPriority.low,
    description: 'Priority level of the purchase order',
  })
  priority?: LevelOfPriority;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
    description: 'Whether the purchase order has been delivered',
  })
  isDelivered?: boolean;

  @ApiProperty({
    type: String,
    required: false,
    example: '2025-01-01',
    description: 'Start date of the purchase order',
  })
  startDate?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: '2025-01-01',
    description: 'End date of the purchase order',
  })
  endDate?: string;
}
