import { ApiProperty } from '@nestjs/swagger';

export class DeliveryObservationsDto {
  @ApiProperty({
    type: String,
    required: false,
    example:
      'La entrega se realizó en perfectas condiciones, todos los productos están en buen estado',
    description: 'Additional observations about the delivery',
  })
  observations?: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['https://example.com/image1.jpg', 'https://example.com/video1.mp4'],
    description: 'URLs of images or videos uploaded as delivery evidence',
  })
  evidenceUrls?: string[];
}
