import { ApiProperty } from '@nestjs/swagger';

export class VerifyOtpDeliveryDto {
  @ApiProperty({
    type: String,
    required: true,
    example: '123456',
    description: '6-digit OTP code for delivery verification',
  })
  otpCode: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Entrega completada exitosamente',
    description: 'Final delivery notes',
  })
  finalNotes?: string;

  @ApiProperty({
    type: String,
    required: false,
    example:
      'La entrega se realizó en perfectas condiciones, todos los productos están en buen estado',
    description: 'Additional observations about the delivery',
  })
  deliveryObservations?: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['https://example.com/image1.jpg', 'https://example.com/video1.mp4'],
    description: 'URLs of images or videos uploaded as delivery evidence',
  })
  evidenceUrls?: string[];
}
