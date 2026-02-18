import { ApiProperty } from '@nestjs/swagger';

/**
 * Base response for handler actions
 */
export class HandlerActionResponseDto {
  @ApiProperty({
    description: 'Success message describing the action result',
    example: 'PAYMENTS_APPROVED_SUCCESSFULLY: 65abc1234567890abcdef123',
  })
  message: string;
}

/**
 * Response for approve actions (total/partial)
 */
export class ApprovePaymentResponseDto extends HandlerActionResponseDto {
  @ApiProperty({
    description: 'Success message with approved payment IDs',
    example: 'PAYMENTS_APPROVED_SUCCESSFULLY: 65abc1234567890abcdef123, 65abc1234567890abcdef456',
  })
  message: string;
}

/**
 * Response for schedule payment action
 */
export class SchedulePaymentResponseDto extends HandlerActionResponseDto {
  @ApiProperty({
    description: 'Success message with scheduled payment count',
    example: 'PAYMENTS_SCHEDULED_SUCCESSFULLY: 3',
  })
  message: string;
}

/**
 * Response for execute payment action
 */
export class ExecutePaymentResponseDto extends HandlerActionResponseDto {
  @ApiProperty({
    description: 'Success message with executed payment count',
    example: 'PAYMENTS_EXECUTED: 5',
  })
  message: string;
}

/**
 * Response for execute individual payment action
 */
export class ExecuteIndividualPaymentResponseDto extends HandlerActionResponseDto {
  @ApiProperty({
    description: 'Success message with payment serial',
    examples: {
      success: {
        value: 'PAYMENT_EXECUTED: PAY-2024-001',
        summary: 'Successful execution',
      },
      failed: {
        value: 'PAYMENT_EXECUTION_FAILED: PAY-2024-001',
        summary: 'Failed execution (recorded)',
      },
    },
  })
  message: string;
}

/**
 * Response for matching agent action
 */
export class MatchPaymentAgentResponseDto {
  @ApiProperty({
    description: 'Matching result status',
    example: 'success',
  })
  status: string;

  @ApiProperty({
    description: 'Array of matched payments with confidence scores',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        paymentId: { type: 'string', example: '65abc1234567890abcdef123' },
        confidence: { type: 'number', example: 0.95 },
        matchedFields: {
          type: 'array',
          items: { type: 'string' },
          example: ['amount', 'beneficiary', 'reference'],
        },
      },
    },
  })
  matches: Array<{
    paymentId: string;
    confidence: number;
    matchedFields: string[];
  }>;
}
