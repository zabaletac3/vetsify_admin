import { ApiProperty } from '@nestjs/swagger';

export class SubPaginationPrePurchaseOrderDto {
  @ApiProperty({
    type: Number,
    required: false,
    example: 10,
  })
  itemLimit: number;

  @ApiProperty({
    type: Number,
    required: false,
    example: 10,
  })
  itemSkip: number;

  @ApiProperty({
    type: String,
    required: false,
    example: 'name',
  })
  itemText: string;

  @ApiProperty({
    type: Number,
    required: false,
    example: 10,
  })
  historyLimit?: number;

  @ApiProperty({
    type: Number,
    required: false,
    example: 0,
  })
  historySkip?: number;

  @ApiProperty({
    type: Number,
    required: false,
    example: 10,
  })
  documentLimit?: number;

  @ApiProperty({
    type: Number,
    required: false,
    example: 0,
  })
  documentSkip?: number;

  @ApiProperty({
    type: String,
    required: false,
    example: 'name',
  })
  searchDocument?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'name',
  })
  searchHistory?: string;
}
