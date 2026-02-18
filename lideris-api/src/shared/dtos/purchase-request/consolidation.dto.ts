import { ApiProperty } from '@nestjs/swagger';
import { PurchaseRequestStatus, PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { LevelOfPriority } from '@shared/enum/generic.enum';
import { Types } from 'mongoose';

export class ConsolidationFilterDto {
  @ApiProperty({
    type: Date,
    required: false,
    description: 'Start date to filter purchase requests',
    example: '2025-10-01',
  })
  startDate?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'End date to filter purchase requests',
    example: '2025-10-30',
  })
  endDate?: string;

  @ApiProperty({
    enum: PurchaseRequestStatus,
    isArray: true,
    required: false,
    description: 'Filter by specific statuses',
    example: PurchaseRequestStatus.new,
  })
  status?: string;

  @ApiProperty({
    type: String,
    isArray: true,
    required: false,
    description: 'Filter by specific departments (ID)',
    example: new Types.ObjectId().toString(),
  })
  departmentId?: string;

  @ApiProperty({
    type: String,
    isArray: true,
    required: false,
    description: 'Filter by specific areas (IDs)',
    example: new Types.ObjectId().toString(),
  })
  areaId?: string;

  @ApiProperty({
    enum: LevelOfPriority,
    required: false,
    description: 'Filter by specific priority',
    example: LevelOfPriority.high,
  })
  priority?: LevelOfPriority;

  @ApiProperty({
    type: String,
    isArray: true,
    required: false,
    description: 'Filter by specific supplier categories (IDs)',
    example: [new Types.ObjectId().toString(), new Types.ObjectId().toString()],
  })
  categorySupplierId?: string[];

  @ApiProperty({
    enum: PurchaseItemType,
    isArray: true,
    required: false,
    description: 'Filter by specific item types (product/service)',
    example: PurchaseItemType.service,
  })
  itemType?: string;
}
