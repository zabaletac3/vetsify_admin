import { ApiProperty } from '@nestjs/swagger';
import { DelayedOrdersOperationType } from '@shared/interfaces/delayed-orders-operation.interface';

/**
 * DTO for delayed orders operations
 */
export class DelayedOrdersOperationDto {
  @ApiProperty({
    enum: DelayedOrdersOperationType,
    description: 'Type of operation to perform',
    example: DelayedOrdersOperationType.CHECK,
  })
  type: DelayedOrdersOperationType;

  @ApiProperty({
    description: 'Company ID (optional for verification, required for scheduling)',
    example: '507f1f77bcf86cd799439011',
    required: false,
  })
  companyId?: string;

  @ApiProperty({
    description: 'Array of company IDs (only for multiple operations)',
    type: [String],
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    required: false,
  })
  companyIds?: string[];

  @ApiProperty({
    description: 'Delay in minutes before execution (only for scheduling)',
    example: 5,
    minimum: 0,
    maximum: 1440,
    required: false,
  })
  delayMinutes?: number;

  @ApiProperty({
    description: 'Interval in minutes between executions (only for recurring scheduling)',
    example: 60,
    minimum: 1,
    maximum: 10080,
    required: false,
  })
  intervalMinutes?: number;

  @ApiProperty({
    description: 'Maximum number of executions (only for recurring scheduling, 0 = unlimited)',
    example: 10,
    minimum: 0,
    required: false,
  })
  maxExecutions?: number;
}
