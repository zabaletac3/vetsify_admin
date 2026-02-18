import { ApiProperty } from '@nestjs/swagger';

export class RescheduleDeliveryDto {
  @ApiProperty({
    type: Date,
    required: true,
    example: '2024-02-15T10:30:00Z',
    description: 'New estimated delivery date',
  })
  newEstimatedDelivery: Date;

  @ApiProperty({
    type: String,
    required: false,
    example: 'El proveedor confirmó que puede entregar en la nueva fecha acordada',
    description: 'Additional observations about the rescheduling',
  })
  additionalObservations?: string;
}
