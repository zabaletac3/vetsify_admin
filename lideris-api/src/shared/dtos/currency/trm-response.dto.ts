import { ApiProperty } from '@nestjs/swagger';

export class TrmResponseDto {
  @ApiProperty({
    type: String,
    description: 'Fecha de la TRM en formato YYYY-MM-DD',
    example: '2024-01-15',
  })
  date: string;

  @ApiProperty({
    type: Number,
    description: 'Valor de la TRM (pesos colombianos por dólar)',
    example: 4200.5,
  })
  value: number;

  @ApiProperty({
    type: String,
    description: 'Moneda base (siempre USD)',
    example: 'USD',
  })
  fromCurrency: string;

  @ApiProperty({
    type: String,
    description: 'Moneda destino (siempre COP)',
    example: 'COP',
  })
  toCurrency: string;

  @ApiProperty({
    type: String,
    description: 'Fuente de la información',
    example: 'Banco de la República de Colombia',
  })
  source: string;

  @ApiProperty({
    type: Date,
    description: 'Fecha y hora de la consulta',
    example: '2024-01-15T10:30:00.000Z',
  })
  consultedAt: Date;
}
