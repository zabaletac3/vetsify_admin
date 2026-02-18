import { ApiProperty } from '@nestjs/swagger';
import { MovementType } from 'src/modules/inventory/inventory.enum';

export class FilterMovementDto {
  @ApiProperty({
    description: 'The type of movement',
    enum: MovementType,
    required: false,
    example: MovementType.In,
  })
  type?: MovementType;

  @ApiProperty({
    description: 'The quantity of movement',
    required: false,
    example: 10,
  })
  quantity?: number;

  @ApiProperty({
    description: 'The reference of movement',
    required: false,
    example: 'REF-123',
  })
  reference?: string;

  @ApiProperty({
    description: 'The batch number of movement',
    required: false,
    example: 'BATCH-123',
  })
  batchNumber?: string;

  @ApiProperty({
    description: 'The expiration date of movement',
    required: false,
    example: '2021-01-01',
  })
  expirationDate?: Date;

  @ApiProperty({
    description: 'The unit cost of movement',
    required: false,
    example: 10,
  })
  unitCostMin?: number;

  @ApiProperty({
    description: 'The unit cost of movement',
    required: false,
    example: 10,
  })
  unitCostMax?: number;

  @ApiProperty({
    description: 'The total value of movement',
    required: false,
    example: 10,
  })
  totalValueMin?: number;

  @ApiProperty({
    description: 'The total value of movement',
    required: false,
    example: 10,
  })
  totalValueMax?: number;

  @ApiProperty({
    description: 'The movement date of movement',
    required: false,
    example: '2021-01-01',
  })
  movementDate?: Date;

  @ApiProperty({
    description: 'The movement date of movement',
    required: false,
    example: '2021-01-01',
  })
  movementDateMin?: Date;

  @ApiProperty({
    description: 'The movement date of movement',
    required: false,
    example: '2021-01-01',
  })
  movementDateMax?: Date;

  //   @ApiProperty({
  //     description: 'The performed by of movement',
  //     required: false,
  //     example: 'John Doe',
  //   })
  //   performedBy?: string;
}
