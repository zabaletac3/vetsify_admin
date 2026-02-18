import { ApiProperty } from '@nestjs/swagger';

export class CancelOrderDto {
  @ApiProperty({
    type: String,
    required: true,
    example: 'El proveedor no puede cumplir con la fecha de entrega acordada',
    description: 'Reason for canceling the purchase order',
  })
  cancellationReason: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Se intentó contactar al proveedor pero no respondió a las comunicaciones',
    description: 'Additional observations about the cancellation',
  })
  additionalObservations?: string;
}
