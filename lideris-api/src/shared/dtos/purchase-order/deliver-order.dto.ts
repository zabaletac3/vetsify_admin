import { ApiProperty } from '@nestjs/swagger';

export class DeliverOrderItemDto {
  @ApiProperty({
    type: String,
    required: true,
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
    description: 'Item ID from the purchase order',
  })
  itemId: string;

  @ApiProperty({
    type: Number,
    required: true,
    example: 2,
    description: 'Quantity to deliver',
  })
  quantity: number;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Apple Macbook Pro M1 2025',
    description: 'Item name for reference',
  })
  itemName?: string;

  @ApiProperty({
    type: Number,
    required: false,
    example: 1500000,
    description: 'Unit price of the item',
  })
  unitPrice?: number;
}

export class DeliverOrderDto {
  @ApiProperty({
    type: [DeliverOrderItemDto],
    required: true,
    description: 'Items to deliver with quantities',
  })
  items: DeliverOrderItemDto[];

  @ApiProperty({
    type: String,
    required: false,
    example: 'Entrega parcial realizada según lo acordado',
    description: 'Additional notes about the delivery',
  })
  deliveryNotes?: string;
}
