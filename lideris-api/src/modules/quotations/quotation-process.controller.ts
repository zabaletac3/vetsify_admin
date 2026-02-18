import { Body, Controller, Get, Param, Post, Version } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  QuotationCompareDto,
  QuotationProceesDto,
  QuotationProcess,
} from '@shared/schemas/quotation-process.schema';

import { QuotationCompareJobData, QuotationProcessService } from './quotation-process.service';

@ApiBearerAuth()
@ApiTags('quotations')
@Controller('quotations')
export class QuotationProcessController {
  constructor(private readonly QuotationProcessService: QuotationProcessService) {}

  @Version('1')
  @ApiOperation({ summary: 'Process quotation' })
  @ApiResponse({
    status: 200,
    description: 'Quotation process enqueued',
    type: QuotationProcess,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @Post('process')
  async processQuotation(@Body() dto: QuotationProceesDto) {
    // Queue the job and create the record in the database
    return await this.QuotationProcessService.enqueueProcessing(dto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Process quotation' })
  @ApiResponse({
    status: 200,
    description: 'Quotation process enqueued',
    type: QuotationProcess,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @Post('process-compare')
  async processQuotationCompare(@Body() dto: QuotationCompareDto) {
    return await this.QuotationProcessService.enqueueCompareQuotations(dto);
  }

  /**
   * Endpoint para consultar el estado de un proceso
   */
  @Version('1')
  @ApiOperation({ summary: 'Get process status' })
  @ApiResponse({
    status: 200,
    description: 'Process status',
    type: QuotationProcess,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Process not found',
  })
  @Get('process/:processId/status')
  async getProcessStatus(@Param('processId') processId: string) {
    return await this.QuotationProcessService.getProcessStatus(processId);
  }

  /**
   * Endpoint para obtener el resultado final
   */
  @Version('1')
  @ApiOperation({ summary: 'Get process result' })
  @ApiResponse({
    status: 200,
    description: 'Process result',
    type: QuotationProcess,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Process not found',
  })
  @Get('process/:processId/result')
  async getProcessResult(@Param('processId') processId: string) {
    return await this.QuotationProcessService.getProcessResult(processId);
  }
}
