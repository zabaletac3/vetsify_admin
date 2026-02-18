import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { MovementType } from 'src/modules/inventory/inventory.enum';

export class InventoryMovementDto {
  @ApiProperty({
    description: 'Product ID',
    type: String,
    required: true,
    example: new Types.ObjectId().toString(),
  })
  productId: string;

  @ApiProperty({
    description: 'Warehouse ID',
    type: String,
    required: false,
    example: new Types.ObjectId().toString(),
  })
  warehouseId?: string;

  @ApiProperty({ description: 'Slot', type: String, required: false })
  slot?: string;

  @ApiProperty({
    description: 'Department ID',
    type: String,
    required: false,
    example: new Types.ObjectId().toString(),
  })
  departmentId?: string;

  @ApiProperty({
    description: 'Movement type',
    enum: MovementType,
    example: MovementType.In,
    required: true,
  })
  type: MovementType;

  @ApiProperty({
    description: 'Quantity moved',
    example: 10,
    required: true,
    minimum: 1,
  })
  quantity: number;

  @ApiProperty({ description: 'Lot number', required: false, example: '1234567890' })
  batchNumber?: string;

  @ApiProperty({
    description: 'Movement reason',
    required: false,
    example: 'Reason for the movement',
  })
  reason?: string;

  @ApiProperty({
    description: 'Reference document',
    required: false,
    example: 'Reference document',
  })
  reference?: string;

  @ApiProperty({
    description: 'Expiration date',
    required: false,
    example: new Date(),
  })
  expirationDate?: Date;
}
