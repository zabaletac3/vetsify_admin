import { Body, Controller, Get, Param, Post, Query, Version } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ConsolidationFilterDto } from '@shared/dtos/purchase-request/consolidation.dto';

import { ConsolidationService, CreateConsolidatedPreOrderDto } from './consolidation.service';

@ApiTags('purchase-requests')
@Controller('purchase-requests')
export class ConsolidationController {
  constructor(private readonly consolidationService: ConsolidationService) {}

  @Version('1')
  @Get(':companyId/consolidation')
  async identifyConsolidationOpportunities(
    @Param('companyId') companyId: string,
    @Query() filters: ConsolidationFilterDto,
  ) {
    return this.consolidationService.identifyConsolidationOpportunities(companyId, filters);
  }

  @Version('1')
  @Post(':companyId/consolidation/create-pre-order')
  async createConsolidatedPreOrder(
    @Param('companyId') companyId: string,
    @Body() createConsolidatedPreOrderDto: CreateConsolidatedPreOrderDto,
  ) {
    return this.consolidationService.createConsolidatedPreOrder(
      companyId,
      createConsolidatedPreOrderDto,
    );
  }
}
