import { Body, Controller, Get, Param, Post, Query, Version } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { WithholdingService } from './services/withholding.service';
import { WithholdingTaxConcept } from './schemas/withholding-tax-concept.schema';
import { WithholdingIcaConcept } from './schemas/withholding-ica-concept.schema';
import { RetentionTaxType } from './enums/withholding.enum';
import { WithholdingSeedService } from './services/withholding-seed.service';
import {
  CalculateIcaInputDto,
  CalculateRetentionInputDto,
  IcaRetentionResultResponseDto,
  RetentionResultResponseDto,
} from './dtos/withholding.dto';

@ApiTags('withholding')
@Controller('withholding')
export class WithholdingController {
  constructor(
    private readonly withholdingService: WithholdingService,
    private readonly withholdingSeedService: WithholdingSeedService,
  ) {}

  @Version('1')
  @Post('calculate')
  async calculateWithholding(
    @Body() input: CalculateRetentionInputDto,
  ): Promise<RetentionResultResponseDto> {
    return this.withholdingService.calculateWithholding(input);
  }

  @Version('1')
  @Post('calculate-ica')
  async calculateIca(@Body() input: CalculateIcaInputDto): Promise<IcaRetentionResultResponseDto> {
    return this.withholdingService.calculateIca(input);
  }

  @Version('1')
  @Get('tax-concepts')
  async getWithholdingTable(
    @Query('taxYear') taxYear?: number,
    @Query('taxType') taxType?: RetentionTaxType,
  ): Promise<WithholdingTaxConcept[]> {
    return this.withholdingService.getWithholdingTable(taxYear, taxType);
  }

  @Version('1')
  @Get('ica-concepts')
  async getIcaTable(
    @Query('municipio') municipio: string,
    @Query('taxYear') taxYear?: number,
  ): Promise<WithholdingIcaConcept[]> {
    return this.withholdingService.getIcaTable(municipio, taxYear);
  }

  @Version('1')
  @Get('tax-concept/:code')
  async getWithholdingConcept(
    @Param('code') code: string,
    @Query('taxYear') taxYear?: number,
  ): Promise<WithholdingTaxConcept> {
    return this.withholdingService.getWithholdingConcept(code, taxYear);
  }

  @Version('1')
  @Post('seed')
  async seed(): Promise<string> {
    return this.withholdingSeedService.executeSeed();
  }
}
