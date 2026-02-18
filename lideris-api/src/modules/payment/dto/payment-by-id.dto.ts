import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';

export class FindPaymentByIdDto {
  @ApiPropertyOptional({ example: 0, description: 'Skip for payment history' })
  historySkip?: number;
  @ApiPropertyOptional({ example: 10, description: 'Limit for payment history' })
  historyLimit?: number;
  @ApiPropertyOptional({ example: '', description: 'Search for payment history' })
  historySearch?: string;
  @ApiPropertyOptional({ example: 0, description: 'Skip for payment executions' })
  executionsSkip?: number;
  @ApiPropertyOptional({ example: 10, description: 'Limit for payment executions' })
  executionsLimit?: number;
  @ApiPropertyOptional({ example: '', description: 'Search for payment executions' })
  executionsSearch?: string;
}

export class FindByIdResponse {
  @ApiProperty({ type: PaymentRecords, description: 'Payment' })
  payment: PaymentDocument;
  @ApiProperty({ type: Number, description: 'Total history' })
  totalHistory: number;
  @ApiProperty({ type: Number, description: 'Total history pages' })
  totalHistoryPages: number;
  @ApiProperty({ type: Number, description: 'Total executions' })
  totalExecutions: number;
  @ApiProperty({ type: Number, description: 'Total executions pages' })
  totalExecutionsPages: number;
}
