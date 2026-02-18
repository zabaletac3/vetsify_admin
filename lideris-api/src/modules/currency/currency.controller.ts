import {
  Controller,
  Get,
  Query,
  Version,
  HttpException,
  HttpStatus,
  Post,
  Body,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse, ApiBody } from '@nestjs/swagger';
import { TrmResponseDto } from '@shared/dtos/currency/trm-response.dto';
import {
  CurrencyConversionRequestDto,
  CurrencyConversionResponseDto,
  MultiCurrencyRatesDto,
  SupportedCurrency,
} from '@shared/dtos/currency/currency-conversion.dto';

import { CurrencyService } from './currency.service';

@ApiTags('currency')
@Controller('currency')
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class CurrencyController {
  constructor(private readonly currencyService: CurrencyService) {}

  @Version('1')
  @Get('trm')
  @ApiOperation({
    summary: 'Obtener TRM del día actual',
    description:
      'Obtiene el valor de la Tasa Representativa del Mercado (TRM) del día actual para conversión de USD a COP',
  })
  @ApiResponse({
    status: 200,
    description: 'TRM del día obtenida exitosamente',
    type: TrmResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'TRM no encontrada para la fecha especificada',
  })
  @ApiResponse({
    status: 503,
    description: 'Servicio de TRM no disponible',
  })
  async getTodayTrm(): Promise<TrmResponseDto> {
    return this.currencyService.getTodayTrm();
  }

  @Version('1')
  @Get('trm/by-date')
  @ApiOperation({
    summary: 'Obtener TRM por fecha específica',
    description: 'Obtiene el valor de la TRM para una fecha específica en formato YYYY-MM-DD',
  })
  @ApiQuery({
    name: 'date',
    type: String,
    required: true,
    description: 'Fecha en formato YYYY-MM-DD',
    example: '2024-01-15',
  })
  @ApiResponse({
    status: 200,
    description: 'TRM de la fecha especificada obtenida exitosamente',
    type: TrmResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Formato de fecha inválido',
  })
  @ApiResponse({
    status: 404,
    description: 'TRM no encontrada para la fecha especificada',
  })
  @ApiResponse({
    status: 503,
    description: 'Servicio de TRM no disponible',
  })
  async getTrmByDate(@Query('date') date: string): Promise<TrmResponseDto> {
    if (!date) {
      throw new HttpException('El parámetro date es requerido', HttpStatus.BAD_REQUEST);
    }

    return this.currencyService.getTrmByDate(date);
  }

  @Version('1')
  @Get('convert/usd-to-cop')
  @ApiOperation({
    summary: 'Convertir USD a COP',
    description: 'Convierte un monto en dólares estadounidenses a pesos colombianos usando la TRM',
  })
  @ApiQuery({
    name: 'amount',
    type: Number,
    required: true,
    description: 'Monto en dólares a convertir',
    example: 100,
  })
  @ApiQuery({
    name: 'date',
    type: String,
    required: false,
    description:
      'Fecha de la TRM a usar (formato YYYY-MM-DD). Por defecto usa la TRM del día actual',
    example: '2024-01-15',
  })
  @ApiResponse({
    status: 200,
    description: 'Conversión realizada exitosamente',
    schema: {
      type: 'object',
      properties: {
        usdAmount: {
          type: 'number',
          description: 'Monto original en USD',
          example: 100,
        },
        copAmount: {
          type: 'number',
          description: 'Monto convertido en COP',
          example: 420050,
        },
        trmValue: {
          type: 'number',
          description: 'Valor de la TRM utilizada',
          example: 4200.5,
        },
        date: {
          type: 'string',
          description: 'Fecha de la TRM utilizada',
          example: '2024-01-15',
        },
        fromCurrency: {
          type: 'string',
          description: 'Moneda origen',
          example: 'USD',
        },
        toCurrency: {
          type: 'string',
          description: 'Moneda destino',
          example: 'COP',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros inválidos',
  })
  @ApiResponse({
    status: 404,
    description: 'TRM no encontrada para la fecha especificada',
  })
  @ApiResponse({
    status: 503,
    description: 'Servicio de conversión no disponible',
  })
  async convertUsdToCop(@Query('amount') amount: string, @Query('date') date?: string) {
    const usdAmount = parseFloat(amount);

    if (isNaN(usdAmount) || usdAmount < 0) {
      throw new HttpException(
        'El monto debe ser un número válido mayor o igual a 0',
        HttpStatus.BAD_REQUEST,
      );
    }

    const trm = date
      ? await this.currencyService.getTrmByDate(date)
      : await this.currencyService.getTodayTrm();
    const copAmount = await this.currencyService.convertUsdToCop(usdAmount, date);

    return {
      usdAmount,
      copAmount,
      trmValue: trm.value,
      date: trm.date,
      fromCurrency: 'USD',
      toCurrency: 'COP',
    };
  }

  @Version('1')
  @Post('convert')
  @ApiOperation({
    summary: 'Convertir entre diferentes monedas',
    description: 'Convierte un monto de una moneda a otra usando tasas de cambio actualizadas',
  })
  @ApiBody({
    type: CurrencyConversionRequestDto,
    description: 'Datos de la conversión de moneda',
  })
  @ApiResponse({
    status: 200,
    description: 'Conversión realizada exitosamente',
    type: CurrencyConversionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de conversión inválidos',
  })
  @ApiResponse({
    status: 404,
    description: 'Tasa de cambio no encontrada',
  })
  async convertCurrency(
    @Body() conversionRequest: CurrencyConversionRequestDto,
  ): Promise<CurrencyConversionResponseDto> {
    return this.currencyService.convertCurrency(conversionRequest);
  }

  @Version('1')
  @Get('rates')
  @ApiOperation({
    summary: 'Obtener tasas de cambio para múltiples monedas',
    description:
      'Obtiene las tasas de cambio actuales para múltiples monedas desde una moneda base',
  })
  @ApiQuery({
    name: 'baseCurrency',
    enum: SupportedCurrency,
    required: false,
    description: 'Moneda base para las tasas de cambio',
    example: SupportedCurrency.USD,
  })
  @ApiQuery({
    name: 'date',
    type: String,
    required: false,
    description: 'Fecha específica para las tasas (formato YYYY-MM-DD)',
    example: '2024-01-15',
  })
  @ApiResponse({
    status: 200,
    description: 'Tasas de cambio obtenidas exitosamente',
    type: MultiCurrencyRatesDto,
  })
  async getMultiCurrencyRates(
    @Query('baseCurrency') baseCurrency?: SupportedCurrency,
    @Query('date') date?: string,
  ): Promise<MultiCurrencyRatesDto> {
    return this.currencyService.getMultiCurrencyRates(baseCurrency, date);
  }

  @Version('1')
  @Get('supported-currencies')
  @ApiOperation({
    summary: 'Obtener lista de monedas soportadas',
    description: 'Retorna la lista de monedas disponibles para conversión',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de monedas soportadas',
    schema: {
      type: 'object',
      properties: {
        currencies: {
          type: 'array',
          items: {
            type: 'string',
            enum: Object.values(SupportedCurrency),
          },
        },
        count: {
          type: 'number',
          description: 'Número total de monedas soportadas',
        },
      },
    },
  })
  async getSupportedCurrencies() {
    return {
      currencies: Object.values(SupportedCurrency),
      count: Object.values(SupportedCurrency).length,
    };
  }

  @Version('1')
  @Get('debug/raw-data')
  @ApiOperation({
    summary: 'Debug: Obtener datos raw del Banco de la República',
    description:
      'Endpoint temporal para debug - obtiene los datos raw de la API del Banco de la República',
  })
  @ApiResponse({
    status: 200,
    description: 'Datos raw obtenidos exitosamente',
  })
  async getRawTrmData() {
    return this.currencyService.getRawTrmData();
  }
}
