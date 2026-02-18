import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DateRangeDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Fecha inicial (ISO 8601)',
    example: '2026-01-15',
  })
  from?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Fecha final (ISO 8601)',
    example: '2026-02-15',
  })
  to?: string;
}

export class SyncPaymentsDto {
  @ApiProperty({
    type: String,
    description: 'URL del documento de soporte (PDF, JPG, PNG)',
    example: 'https://lideris.s3.amazonaws.com/comprobantes/comprobante-bbva.pdf',
  })
  documentUrl: string;

  @ApiProperty({
    type: String,
    description: 'ID de la compañía (MongoDB ObjectId)',
    example: '67fd2a95f8f66b591dc9b20d',
  })
  companyId: string;

  @ApiPropertyOptional({
    type: Number,
    description:
      'Días hacia atrás para buscar pagos (default: 90). Se ignora si se especifica dateRange.',
    example: 90,
    default: 90,
  })
  lookbackDays?: number;

  @ApiPropertyOptional({
    type: () => DateRangeDto,
    description:
      'Rango de fechas específico para buscar pagos. Si se especifica, ignora lookbackDays.',
  })
  dateRange?: DateRangeDto;
}
