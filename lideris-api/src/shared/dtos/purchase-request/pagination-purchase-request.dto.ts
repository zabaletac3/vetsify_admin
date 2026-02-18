import { ApiProperty } from '@nestjs/swagger';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import PaginationDto from '../pagination.dto';

export default class PaginationPurchaseRequestDto extends PaginationDto {
  @ApiProperty({
    type: String,
    enum: PurchaseRequestStatus,
    example: PurchaseRequestStatus.new,
    required: false,
  })
  status?: PurchaseRequestStatus;

  @ApiProperty({ type: Boolean, example: true, required: false })
  isUrgent?: boolean;

  @ApiProperty({ type: String, example: 'title', required: false })
  title?: string;

  @ApiProperty({ type: String, example: 'description', required: false })
  description?: string;

  @ApiProperty({ type: String, example: 'priority', required: false })
  priority?: string;
}
