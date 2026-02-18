import { ApiProperty } from '@nestjs/swagger';
import { PaymentStatus } from '@shared/enum/payment.enum';

import PaginationDto from '../pagination.dto';

export default class PaginationPaymentDto extends PaginationDto {
  @ApiProperty({ type: String, required: false, example: '2025-01-01' })
  date?: string;

  @ApiProperty({
    type: String,
    enum: PaymentStatus,
    example: PaymentStatus.PENDING,
    required: false,
  })
  status?: PaymentStatus;

  @ApiProperty({ type: String, required: false, example: '667061706170617061706170' })
  companyId: string;
}
