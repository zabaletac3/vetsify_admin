import { ApiProperty, OmitType } from '@nestjs/swagger';
import PaginationDto from '@shared/dtos/pagination.dto';

import { HistoryPayment } from '../schemas/payment-history.schema';

export class PaymentsHistoryFilterDto extends PaginationDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by user name or id',
  })
  search?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by creation date - initial date',
  })
  createInitialDate?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by creation date - final date',
  })
  createEndDate?: Date;
}

class PaymentsHistoryFilterApplyPerformedByPositionDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Position ID',
  })
  _id?: string;
  @ApiProperty({
    type: String,
    required: false,
    description: 'Position name',
  })
  name?: string;
}

class PaymentsHistoryFilterApplyPerformedByDto {
  @ApiProperty({
    type: String,
    required: false,
    description: '  User ID',
  })
  performedBy?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User name',
  })
  fullName?: string;

  @ApiProperty({
    type: [PaymentsHistoryFilterApplyPerformedByPositionDto],
    required: false,
    description: 'User position',
  })
  position?: [PaymentsHistoryFilterApplyPerformedByPositionDto];
}

export class PaymentsHistoryFilterApplyDto extends OmitType(HistoryPayment, [
  'performedBy',
  '_id',
]) {
  @ApiProperty({
    type: String,
    required: false,
    description: '  Payment event ID',
  })
  _id?: string;

  @ApiProperty({
    type: PaymentsHistoryFilterApplyPerformedByDto,
    required: false,
    description: 'Performed by user',
  })
  performedBy?: PaymentsHistoryFilterApplyPerformedByDto;
}
