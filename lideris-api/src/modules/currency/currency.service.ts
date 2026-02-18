import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { TrmResponseDto } from '@shared/dtos/currency/trm-response.dto';
import {
  CurrencyConversionRequestDto,
  CurrencyConversionResponseDto,
  MultiCurrencyRatesDto,
  SupportedCurrency,
} from '@shared/dtos/currency/currency-conversion.dto';
import { firstValueFrom } from 'rxjs';
import { DateTime } from 'luxon';

@Injectable()
export class CurrencyService {
  private readonly logger = new Logger(CurrencyService.name);
  private readonly BANCO_REPUBLICA_API_URL =
    'https://www.datos.gov.co/api/views/32sa-8pi3/rows.json';
  private readonly EXCHANGE_RATE_API_URL = 'https://api.exchangerate-api.com/v4/latest';
  private readonly FIXER_API_URL = 'https://api.fixer.io/latest';

  // Tasas de cambio fijas como fallback (actualizadas manualmente)
  private readonly FALLBACK_RATES: Record<string, number> = {
    USD: 1.0,
    EUR: 0.85,
    CNY: 7.2,
    COP: 4200,
    GBP: 0.78,
    JPY: 150.0,
    CAD: 1.35,
    AUD: 1.52,
    BRL: 5.1,
    MXN: 18.5,
  };

  constructor(private readonly httpService: HttpService) {}

  /**
   * Obtiene el valor de la TRM del día actual
   * @returns Promise con el valor de la TRM
   * @throws HttpException si hay error al obtener la TRM
   */
  async getTodayTrm(): Promise<TrmResponseDto> {
    try {
      const today = DateTime.now().toISODate();

      return await this.getTrmByDate(today);
    } catch (error) {
      this.logger.error(`Error obteniendo TRM del día: ${error.message}`, error.stack);

      throw new HttpException('Error al obtener la TRM del día', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Obtiene el valor de la TRM para una fecha específica
   * @param date - Fecha en formato YYYY-MM-DD
   * @returns Promise con el valor de la TRM
   * @throws HttpException si hay error al obtener la TRM
   */
  async getTrmByDate(date: string): Promise<TrmResponseDto> {
    try {
      // Validar formato de fecha
      const dateObj = DateTime.fromISO(date);

      if (!dateObj.isValid) {
        throw new HttpException(
          'Formato de fecha inválido. Use YYYY-MM-DD',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Obtener datos del Banco de la República
      this.logger.log(`Obteniendo TRM para fecha: ${date}`);

      const response = await firstValueFrom(
        this.httpService.get(this.BANCO_REPUBLICA_API_URL, {
          timeout: 10000,
          headers: {
            'User-Agent': 'Lideris-API/1.0',
          },
        }),
      );

      const data = response.data;

      this.logger.log(`Respuesta recibida del Banco de la República. Status: ${response.status}`);

      if (!data || !data.data || !Array.isArray(data.data)) {
        this.logger.error('Estructura de datos inválida recibida del Banco de la República');
        throw new HttpException('Datos de TRM no disponibles', HttpStatus.SERVICE_UNAVAILABLE);
      }

      this.logger.log(`Total de registros TRM disponibles: ${data.data.length}`);

      // Buscar la TRM para la fecha especificada
      const trmData = this.findTrmForDate(data.data, date);

      if (!trmData) {
        this.logger.warn(`TRM no encontrada para la fecha ${date}. Buscando la más cercana...`);
        throw new HttpException(`TRM no encontrada para la fecha ${date}`, HttpStatus.NOT_FOUND);
      }

      this.logger.log(`TRM encontrada: ${trmData.value} COP para fecha ${trmData.date}`);

      return {
        date: trmData.date,
        value: trmData.value,
        fromCurrency: 'USD',
        toCurrency: 'COP',
        source: 'Banco de la República de Colombia',
        consultedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(`Error obteniendo TRM para fecha ${date}: ${error.message}`, error.stack);

      throw new HttpException('Error al obtener la TRM', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Busca la TRM para una fecha específica en los datos del Banco de la República
   * @param data - Array de datos de la API
   * @param targetDate - Fecha objetivo en formato YYYY-MM-DD
   * @returns Datos de TRM o null si no se encuentra
   */
  private findTrmForDate(data: any[], targetDate: string): { date: string; value: number } | null {
    // La estructura real es: [id, uuid, position, created_at, created_meta, updated_at, updated_meta, meta, valor, unidad, fecha, fecha_corte]
    // Índices: 0=id, 1=uuid, 2=position, 3=created_at, 4=created_meta, 5=updated_at, 6=updated_meta, 7=meta, 8=valor, 9=unidad, 10=fecha, 11=fecha_corte

    for (const item of data) {
      if (Array.isArray(item) && item.length >= 12) {
        const valor = item[8]; // Valor de la TRM
        const fecha = item[10]; // Fecha de la TRM

        if (valor && fecha) {
          // Parsear la fecha del formato ISO
          const parsedDate = this.parseIsoDate(fecha);

          if (parsedDate === targetDate) {
            const value = parseFloat(valor);

            if (!isNaN(value) && value > 0) {
              return { date: parsedDate, value };
            }
          }
        }
      }
    }

    // Si no encontramos la fecha exacta, buscar la más cercana anterior
    return this.findClosestTrm(data, targetDate);
  }

  /**
   * Busca la TRM más cercana anterior a la fecha especificada
   * @param data - Array de datos de la API
   * @param targetDate - Fecha objetivo
   * @returns Datos de TRM más cercanos o null
   */
  private findClosestTrm(data: any[], targetDate: string): { date: string; value: number } | null {
    const targetDateTime = DateTime.fromISO(targetDate);
    let closestTrm: { date: string; value: number } | null = null;
    let closestDiff = Infinity;

    for (const item of data) {
      if (Array.isArray(item) && item.length >= 12) {
        const valor = item[8]; // Valor de la TRM
        const fecha = item[10]; // Fecha de la TRM

        if (valor && fecha) {
          const parsedDate = this.parseIsoDate(fecha);

          if (parsedDate) {
            const itemDateTime = DateTime.fromISO(parsedDate);

            if (itemDateTime.isValid && itemDateTime <= targetDateTime) {
              const diff = targetDateTime.diff(itemDateTime, 'days').days;

              if (diff < closestDiff) {
                const value = parseFloat(valor);

                if (!isNaN(value) && value > 0) {
                  closestTrm = { date: parsedDate, value };
                  closestDiff = diff;
                }
              }
            }
          }
        }
      }
    }

    return closestTrm;
  }

  /**
   * Parsea fechas en formato ISO a YYYY-MM-DD
   * @param dateStr - String de fecha en formato ISO
   * @returns Fecha en formato YYYY-MM-DD o null si no se puede parsear
   */
  private parseIsoDate(dateStr: string): string | null {
    try {
      const parsed = DateTime.fromISO(dateStr);

      if (parsed.isValid) {
        return parsed.toISODate();
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Parsea diferentes formatos de fecha a YYYY-MM-DD
   * @param dateStr - String de fecha en cualquier formato
   * @returns Fecha en formato YYYY-MM-DD o null si no se puede parsear
   */
  private parseDate(dateStr: string): string | null {
    try {
      // Intentar diferentes formatos de fecha
      const formats = [
        'YYYY-MM-DD',
        'DD/MM/YYYY',
        'MM/DD/YYYY',
        'YYYY/MM/DD',
        'DD-MM-YYYY',
        'MM-DD-YYYY',
      ];

      for (const format of formats) {
        const parsed = DateTime.fromFormat(dateStr, format);

        if (parsed.isValid) {
          return parsed.toISODate();
        }
      }

      // Intentar parseo automático
      const autoParsed = DateTime.fromISO(dateStr);

      if (autoParsed.isValid) {
        return autoParsed.toISODate();
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Convierte un monto de USD a COP usando la TRM del día
   * @param usdAmount - Monto en dólares
   * @param date - Fecha opcional para la TRM (por defecto hoy)
   * @returns Monto convertido a pesos colombianos
   */
  async convertUsdToCop(usdAmount: number, date?: string): Promise<number> {
    try {
      const trm = date ? await this.getTrmByDate(date) : await this.getTodayTrm();

      return Math.round(usdAmount * trm.value * 100) / 100; // Redondear a 2 decimales
    } catch (error) {
      this.logger.error(`Error convirtiendo USD a COP: ${error.message}`, error.stack);

      throw new HttpException('Error al convertir moneda', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Convierte entre diferentes monedas
   * @param conversionRequest - Datos de la conversión
   * @returns Resultado de la conversión
   */
  async convertCurrency(
    conversionRequest: CurrencyConversionRequestDto,
  ): Promise<CurrencyConversionResponseDto> {
    try {
      const { amount, fromCurrency, toCurrency, date } = conversionRequest;

      // Si es conversión a COP, usar TRM del Banco de la República
      if (toCurrency === SupportedCurrency.COP) {
        const trm = date ? await this.getTrmByDate(date) : await this.getTodayTrm();
        const convertedAmount = this.convertAmount(amount, fromCurrency, toCurrency, trm.value);

        return {
          originalAmount: amount,
          convertedAmount,
          exchangeRate: trm.value,
          fromCurrency,
          toCurrency,
          date: trm.date,
          source: 'Banco de la República de Colombia',
          consultedAt: new Date(),
        };
      }

      // Para otras conversiones, usar API externa
      const rates = await this.getExchangeRates(fromCurrency, date);
      const exchangeRate = rates[toCurrency] || this.FALLBACK_RATES[toCurrency];

      if (!exchangeRate) {
        throw new HttpException(
          `Tasa de cambio no disponible para ${fromCurrency} a ${toCurrency}`,
          HttpStatus.NOT_FOUND,
        );
      }

      const convertedAmount = this.convertAmount(amount, fromCurrency, toCurrency, exchangeRate);

      return {
        originalAmount: amount,
        convertedAmount,
        exchangeRate,
        fromCurrency,
        toCurrency,
        date: date || DateTime.now().toISODate(),
        source: 'Exchange Rate API',
        consultedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error en conversión de moneda: ${error.message}`, error.stack);
      throw new HttpException('Error al convertir moneda', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Obtiene tasas de cambio para múltiples monedas
   * @param baseCurrency - Moneda base (por defecto USD)
   * @param date - Fecha específica (opcional)
   * @returns Tasas de cambio para múltiples monedas
   */
  async getMultiCurrencyRates(
    baseCurrency: SupportedCurrency = SupportedCurrency.USD,
    date?: string,
  ): Promise<MultiCurrencyRatesDto> {
    try {
      const rates = await this.getExchangeRates(baseCurrency, date);
      const targetDate = date || DateTime.now().toISODate();

      return {
        date: targetDate,
        rates,
        baseCurrency,
        source: 'Exchange Rate API',
        consultedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error obteniendo tasas múltiples: ${error.message}`, error.stack);
      throw new HttpException('Error al obtener tasas de cambio', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Obtiene tasas de cambio desde una API externa
   * @param baseCurrency - Moneda base
   * @param date - Fecha específica
   * @returns Tasas de cambio
   */
  private async getExchangeRates(
    baseCurrency: SupportedCurrency,
    _date?: string,
  ): Promise<Record<string, number>> {
    try {
      // Intentar con Exchange Rate API primero
      const url = `${this.EXCHANGE_RATE_API_URL}/${baseCurrency}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          timeout: 5000,
          headers: {
            'User-Agent': 'Lideris-API/1.0',
          },
        }),
      );

      if (response.data && response.data.rates) {
        return response.data.rates;
      }

      throw new Error('No se pudieron obtener tasas de la API externa');
    } catch (error) {
      this.logger.warn(`API externa falló, usando tasas de fallback: ${error.message}`);

      return this.FALLBACK_RATES;
    }
  }

  /**
   * Convierte un monto usando la tasa de cambio
   * @param amount - Monto a convertir
   * @param fromCurrency - Moneda origen
   * @param toCurrency - Moneda destino
   * @param exchangeRate - Tasa de cambio
   * @returns Monto convertido
   */
  private convertAmount(
    amount: number,
    fromCurrency: SupportedCurrency,
    toCurrency: SupportedCurrency,
    exchangeRate: number,
  ): number {
    // Si es la misma moneda, no hay conversión
    if (fromCurrency === toCurrency) {
      return amount;
    }

    // Para conversión a COP desde USD, usar directamente la TRM
    if (fromCurrency === SupportedCurrency.USD && toCurrency === SupportedCurrency.COP) {
      return Math.round(amount * exchangeRate * 100) / 100;
    }

    // Para otras conversiones, usar la tasa de cambio
    return Math.round(amount * exchangeRate * 100) / 100;
  }

  /**
   * Método de debug para obtener datos raw del Banco de la República
   * @returns Datos raw de la API
   */
  async getRawTrmData() {
    try {
      const response = await firstValueFrom(
        this.httpService.get(this.BANCO_REPUBLICA_API_URL, {
          timeout: 10000,
          headers: {
            'User-Agent': 'Lideris-API/1.0',
          },
        }),
      );

      return {
        status: response.status,
        dataLength: response.data?.data?.length || 0,
        firstRecord: response.data?.data?.[0] || null,
        lastRecord: response.data?.data?.[response.data?.data?.length - 1] || null,
        meta: response.data?.meta || null,
      };
    } catch (error) {
      this.logger.error(`Error obteniendo datos raw: ${error.message}`, error.stack);
      throw new HttpException('Error al obtener datos raw', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
