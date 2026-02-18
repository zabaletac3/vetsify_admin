import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Inventory } from '@shared/schemas/inventory.schema';

export class CreateInventoryDto extends OmitType(Inventory, ['deletedAt']) {
  @ApiProperty({
    description: 'The slot of the inventory',
    type: String,
    required: false,
    example: '1',
  })
  slot?: string;
}
