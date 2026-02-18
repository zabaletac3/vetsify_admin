import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Product } from '@shared/schemas/product.schema';

export class CreateProductDto extends OmitType(Product, ['refCode', 'deletedAt', 'isActive']) {
  @ApiProperty({
    type: Number,
    required: false,
    example: 10,
  })
  quantity?: number;

  @ApiProperty({
    type: String,
    required: false,
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
    description: 'Required if quantity > 0',
  })
  warehouseId?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
    description: 'Required if quantity > 0',
  })
  slot?: string;
}
