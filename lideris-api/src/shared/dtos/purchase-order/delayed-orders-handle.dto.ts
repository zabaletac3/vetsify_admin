import { ApiProperty } from '@nestjs/swagger';
import { DelayedOrdersAction } from '@shared/enum/delayed-orders-action.enum';

/**
 * DTO for unified delayed orders operations
 */
export class DelayedOrdersHandle {
  @ApiProperty({
    type: String,
    enum: DelayedOrdersAction,
    required: true,
    description: 'Action to perform',
    example: 'check',
  })
  action: DelayedOrdersAction;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Company ID (required for scheduling operations)',
    example: '507f1f77bcf86cd799439011',
  })
  companyId?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Array of company IDs (required for multiple scheduling operations)',
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
  })
  companyIds?: string[];

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Delay in minutes before execution (only for scheduling operations)',
    example: 5,
    minimum: 0,
    maximum: 1440,
  })
  delayMinutes?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Interval in minutes between executions (only for recurring scheduling)',
    example: 60,
    minimum: 1,
    maximum: 10080,
  })
  intervalMinutes?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Maximum number of executions (only for recurring scheduling, 0 = unlimited)',
    example: 10,
    minimum: 0,
  })
  maxExecutions?: number;
}
