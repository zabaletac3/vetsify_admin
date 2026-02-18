import { ApiProperty } from '@nestjs/swagger';
import { PrePurchaseOrderStatus } from '@shared/enum/pre-purchase-order.enum';
import { Types } from 'mongoose';

import PaginationDto from '../pagination.dto';

export class PrePurchaseOrderFiltersDto {
  @ApiProperty({
    type: String,
    enum: PrePurchaseOrderStatus,
    example: PrePurchaseOrderStatus.NOT_QUOTED,
    required: false,
    description: 'Filter by status',
  })
  status?: PrePurchaseOrderStatus;

  @ApiProperty({
    type: String,
    example: 'Alta',
    required: false,
    description: 'Filter by priority level',
  })
  priority?: string;

  @ApiProperty({
    type: String,
    example: new Types.ObjectId().toString(),
    required: false,
    description: 'Filter by responsible user ID',
  })
  userResponsibleId?: string;

  @ApiProperty({
    type: String,
    example: new Types.ObjectId().toString(),
    required: false,
    description: 'Filter by requesting area ID',
  })
  areaId?: string;

  @ApiProperty({
    type: String,
    example: new Types.ObjectId().toString(),
    required: false,
    description: 'Filter by department ID',
  })
  departmentId?: string;

  @ApiProperty({
    type: String,
    example: new Types.ObjectId().toString(),
    required: false,
    description: 'Filter by company ID',
  })
  companyId?: string;

  @ApiProperty({
    type: String,
    example: 'Purchase Order Title',
    required: false,
    description: 'Search in title field',
  })
  title?: string;

  @ApiProperty({
    type: String,
    example: 'Description text',
    required: false,
    description: 'Search in description field',
  })
  description?: string;

  @ApiProperty({
    type: Date,
    example: new Date('2024-01-01'),
    required: false,
    description: 'Filter by creation date from',
  })
  startDate?: Date;

  @ApiProperty({
    type: Date,
    example: new Date('2024-12-31'),
    required: false,
    description: 'Filter by creation date to',
  })
  endDate?: Date;

  @ApiProperty({
    type: Number,
    example: 1,
    required: false,
    description: 'Minimum number of items',
  })
  minItems?: number;

  @ApiProperty({
    type: Number,
    example: 10,
    required: false,
    description: 'Maximum number of items',
  })
  maxItems?: number;

  @ApiProperty({
    type: String,
    example: 'POC-1234ABC',
    required: false,
    description: 'Search by serial number',
  })
  serial?: string;

  @ApiProperty({
    type: String,
    example: 'search',
    required: false,
    description: 'Search by name, description, serial, etc.',
  })
  search?: string;
}

export class PaginationPrePurchaseOrderDto extends PaginationDto {
  @ApiProperty({
    type: PrePurchaseOrderFiltersDto,
    required: false,
    description: 'Filter options for pre-purchase orders',
  })
  filters?: PrePurchaseOrderFiltersDto;
}
