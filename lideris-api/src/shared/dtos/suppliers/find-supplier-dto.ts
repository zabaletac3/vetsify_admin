import { ApiPropertyOptional } from '@nestjs/swagger';

export class FindSuppliersDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Search keyword (name, email, etc.)',
    example: 'john',
  })
  search?: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Filter by supplier status',
    example: 'active',
    enum: ['active', 'inactive'],
  })
  status?: 'active' | 'inactive';

  @ApiPropertyOptional({
    type: Number,
    description: 'Number of records to skip (for pagination)',
    example: 0,
  })
  skip?: number;

  @ApiPropertyOptional({
    type: Number,
    description: 'Maximum number of records to return',
    example: 10,
  })
  limit?: number;
}
