import { ApiPropertyOptional } from '@nestjs/swagger';

import PaginationDto from './pagination.dto';

export class SearchDto extends PaginationDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Search keyword (name, email, etc.)',
    example: 'john',
  })
  search?: string;
}
