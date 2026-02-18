import { ApiProperty } from '@nestjs/swagger';

export enum SupportedCurrency {
  USD = 'USD',
  EUR = 'EUR',
  CNY = 'CNY',
  COP = 'COP',
  GBP = 'GBP',
  JPY = 'JPY',
  CAD = 'CAD',
  AUD = 'AUD',
  BRL = 'BRL',
  MXN = 'MXN',
}

export class CurrencyConversionRequestDto {
  @ApiProperty({
    type: Number,
    description: 'Monto a convertir',
    example: 100,
  })
  amount: number;

  @ApiProperty({
    enum: SupportedCurrency,
    description: 'Moneda origen',
    example: SupportedCurrency.USD,
  })
  fromCurrency: SupportedCurrency;

  @ApiProperty({
    enum: SupportedCurrency,
    description: 'Moneda destino',
    example: SupportedCurrency.COP,
  })
  toCurrency: SupportedCurrency;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Fecha específica para la conversión (formato YYYY-MM-DD)',
    example: '2024-01-15',
  })
  date?: string;
}

export class CurrencyConversionResponseDto {
  @ApiProperty({ type: Number, description: 'Monto original' })
  originalAmount: number;

  @ApiProperty({ type: Number, description: 'Monto convertido' })
  convertedAmount: number;

  @ApiProperty({ type: Number, description: 'Tasa de cambio utilizada' })
  exchangeRate: number;

  @ApiProperty({ type: String, description: 'Moneda origen' })
  fromCurrency: string;

  @ApiProperty({ type: String, description: 'Moneda destino' })
  toCurrency: string;

  @ApiProperty({ type: String, description: 'Fecha de la tasa de cambio' })
  date: string;

  @ApiProperty({ type: String, description: 'Fuente de la tasa de cambio' })
  source: string;

  @ApiProperty({ type: Date, description: 'Fecha y hora de la consulta' })
  consultedAt: Date;
}

export class MultiCurrencyRatesDto {
  @ApiProperty({ type: String, description: 'Fecha de las tasas' })
  date: string;

  @ApiProperty({
    type: 'object',
    description: 'Tasas de cambio desde USD a otras monedas',
    additionalProperties: { type: 'number' },
  })
  rates: Record<string, number>;

  @ApiProperty({ type: String, description: 'Moneda base' })
  baseCurrency: string;

  @ApiProperty({ type: String, description: 'Fuente de las tasas' })
  source: string;

  @ApiProperty({ type: Date, description: 'Fecha y hora de la consulta' })
  consultedAt: Date;
}
