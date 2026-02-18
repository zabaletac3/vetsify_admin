import { ApiProperty } from '@nestjs/swagger';
import PaginationDto from '@shared/dtos/pagination.dto';

import { PaymentType } from '../enums/payment.enum';

export class PaymentsFilterDto extends PaginationDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by beneficiary name or serial',
  })
  search?: string;

  @ApiProperty({ enum: PaymentType, required: false, description: 'Filter by payment type' })
  paymentType?: PaymentType;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Filter by total value - initial value',
  })
  totalValueInitial?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Filter by total value - final value',
  })
  totalValueFinal?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Filter by pending balance - initial value',
  })
  pendingBalanceInitial?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Filter by pending balance - final value',
  })
  pendingBalanceFinal?: number;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by programed date - initial date',
  })
  programedInitialDate?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by programed date - final date',
  })
  programedEndDate?: Date;

  @ApiProperty({ type: Boolean, required: false, description: 'Filter by status programed' })
  isProgramed?: boolean;

  @ApiProperty({ type: Date, required: false, description: 'Filter by limit date - initial date' })
  limitInitialDate?: Date;

  @ApiProperty({ type: Date, required: false, description: 'Filter by limit date - final date' })
  limitEndDate?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by payment status',
    example: 'pending,approved_total',
  })
  status?: string;
}

export class PaymentsMetricsDto {
  @ApiProperty({
    type: Number,
    description: 'Payments with status pending',
    example: 5,
  })
  toManage: number;

  @ApiProperty({
    type: Number,
    description: 'Payments with due date in the past',
    example: 2,
  })
  overdue: number;

  @ApiProperty({
    type: Number,
    description: 'Payments with status completed, payment_executed, or paid',
    example: 10,
  })
  managed: number;

  @ApiProperty({
    type: Number,
    description:
      'Payments in intermediate states (accounting review, audit, bank verification, etc.)',
    example: 3,
  })
  inManagement: number;
}
