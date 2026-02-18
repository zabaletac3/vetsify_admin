import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaymentEventInvoiceDto {
  // @ApiProperty({
  //   type: String,
  //   example: 'FAC-001234',
  //   description: 'Número de factura del proveedor',
  // })
  invoiceNumber: string;

  @ApiProperty({
    type: String,
    example: '2026-01-20',
    description: 'Fecha de emisión de la factura',
  })
  invoiceDate: string;

  @ApiProperty({
    type: String,
    example: 'https://storage.example.com/factura.pdf',
    description: 'URL del documento adjunto',
  })
  documentUrl: string;

  @ApiProperty({
    type: String,
    example: 'Factura FAC-001234.pdf',
    description: 'Nombre del archivo',
  })
  documentName: string;
}

export class CreatePaymentEventDto {
  @ApiProperty({
    type: Number,
    example: 5000000,
    description: 'Monto del evento de pago',
  })
  amount: number;

  @ApiProperty({
    type: String,
    example: '2026-02-15',
    description: 'Fecha de vencimiento del evento',
  })
  dueDate: string;

  @ApiProperty({
    type: PaymentEventInvoiceDto,
    description: 'Información de la factura adjunta (obligatoria)',
  })
  invoice: PaymentEventInvoiceDto;

  @ApiPropertyOptional({
    type: String,
    example: 'Primera cuota según contrato',
    description: 'Notas adicionales',
  })
  notes?: string;
}
