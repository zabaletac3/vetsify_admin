import { Controller, Get, Query, Version } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FormattedHistoryUserLogAudit } from '@shared/interfaces/history-user-log.interface';
import { ResponseHistoryUserLogAudit } from '@shared/dtos/history-user-log/response-history-user-log-audit.dto';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { HistoryUserLogsService } from './history-user-logs.service';

@ApiTags('History-user-logs')
@Controller('history-user-logs')
export class HistoryUserLogsController {
  constructor(private readonly historyUserLogsService: HistoryUserLogsService) {}

  @Version('1')
  @ApiOperation({
    summary: 'Get all history user log audits',
    description: 'Get all history user log audits, grouped by collection',
  })
  @ApiQuery({
    name: 'pagination',
    type: PaginationDto,
    required: true,
  })
  @ApiPaginatedResponse(ResponseHistoryUserLogAudit)
  @Get()
  async findAll(
    @Query() pagination: PaginationDto,
  ): Promise<PaginationResponseDto<FormattedHistoryUserLogAudit>> {
    return this.historyUserLogsService.findAll(pagination);
  }
}
