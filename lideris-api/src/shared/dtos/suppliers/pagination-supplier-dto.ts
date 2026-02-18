import { ApiProperty } from '@nestjs/swagger';

import PaginationDto from '../pagination.dto';

export default class PaginationSupplierDto extends PaginationDto {
  @ApiProperty({
    type: String,
    required: false,
    example: 'search',
  })
  search?: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['sistema', 'hardware', 'software'],
  })
  categoyNames?: string[];
}
