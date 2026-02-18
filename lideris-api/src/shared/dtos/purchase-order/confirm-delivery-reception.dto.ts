import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for confirming delivery reception
 */
export class ConfirmDeliveryReceptionDto {
  @ApiProperty({
    description: 'Additional observations about the delivery',
    type: String,
    example: 'Entrega en perfecto estado, todos los items correctos',
    required: false,
  })
  observations?: string;

  @ApiProperty({
    description: 'Evidence URLs (images, videos, documents)',
    type: [String],
    example: [
      'https://example.com/delivery-evidence1.jpg',
      'https://example.com/delivery-evidence2.mp4',
    ],
    required: false,
  })
  evidenceUrls?: string[];

  @ApiProperty({
    description: 'Confirmation that all items match the order',
    type: Boolean,
    example: true,
    required: true,
  })
  itemsMatch: boolean;
}
