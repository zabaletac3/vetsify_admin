import { ApiProperty } from '@nestjs/swagger';

export class SubPaginationPurchaseOrderDto {
  @ApiProperty({ type: Number, required: false, default: 10, minimum: 1, maximum: 100 })
  itemLimit?: number = 10;

  @ApiProperty({ type: Number, required: false, default: 0, minimum: 0 })
  itemSkip?: number = 0;

  @ApiProperty({ type: String, required: false, default: '' })
  itemText?: string = '';

  @ApiProperty({ type: Number, required: false, default: 10, minimum: 1, maximum: 100 })
  historyLimit?: number = 10;

  @ApiProperty({ type: Number, required: false, default: 0, minimum: 0 })
  historySkip?: number = 0;

  @ApiProperty({ type: String, required: false, default: '' })
  historySearch?: string = '';

  @ApiProperty({ type: Number, required: false, default: 10, minimum: 1, maximum: 100 })
  documentLimit?: number = 10;

  @ApiProperty({ type: Number, required: false, default: 0, minimum: 0 })
  documentSkip?: number = 0;

  @ApiProperty({ type: String, required: false, default: '' })
  documentSearch?: string = '';

  @ApiProperty({ type: String, required: false, default: '' })
  paymentEventsSearch?: string = '';

  @ApiProperty({ type: Number, required: false, default: 10, minimum: 1, maximum: 100 })
  paymentEventsLimit?: number = 10;

  @ApiProperty({ type: Number, required: false, default: 0, minimum: 0 })
  paymentEventsSkip?: number = 0;
}
