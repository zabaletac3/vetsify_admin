import { ApiProperty } from '@nestjs/swagger';

export default class PaginationDto {
  @ApiProperty({
    type: Number,
    required: true,
    example: 10,
  })
  limit: number;

  @ApiProperty({
    type: Number,
    required: true,
    example: 0,
  })
  skip: number;
}

export class PaginationResponseDto<T> {
  @ApiProperty({
    description: 'The data of the response',
    type: [Object],
  })
  items: T[];

  @ApiProperty({
    description: 'The total number of items',
    example: 100,
  })
  total: number;

  @ApiProperty({
    description: 'The total number of pages',
    example: 10,
  })
  totalPages: number;
}
