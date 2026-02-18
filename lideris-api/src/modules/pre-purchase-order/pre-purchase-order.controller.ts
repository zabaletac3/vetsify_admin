import { Controller, Get, Query, UsePipes, Version, Param, Patch, Body, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { PaginationPrePurchaseOrderDto } from '@shared/dtos/pre-purchase-order/pagination-pre-purchase-order.dto';
import { PrePurchaseOrder } from '@shared/schemas/pre-purchase-order.schema';
import { AbacFilter } from '@shared/decorators/abac-filter.decorator';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';
import { UpdatePrePurchaseOrderDto } from '@shared/dtos/pre-purchase-order/pre-purchase.dto';
import { SubPaginationPrePurchaseOrderDto } from '@shared/dtos/pre-purchase-order/sub-pagination-pre-purchase-order.dto';
import { PrePurchaseOrderByIdDto } from '@shared/dtos/pre-purchase-order/pre-purchase-order-by-id.dto';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';

import { PrePurchaseOrderService } from './pre-purchase-order.service';
import {
  PaginationPrePurchaseOrderSchema,
  PrePurchaseOrderIdSchema,
  UpdatePrePurchaseOrderSchema,
} from './joi-validation';

@ApiTags('pre-purchase-orders')
@Controller('pre-purchase-orders')
export class PrePurchaseOrderController {
  constructor(private readonly prePurchaseOrderService: PrePurchaseOrderService) {}

  @Get()
  @Version('1')
  @ApiOperation({
    summary: 'Get all pre-purchase orders with filtering and pagination',
    description:
      'Retrieve pre-purchase orders with support for multiple filter types including status, priority, responsible user, area, department, company, date ranges, and text search',
  })
  @UsePipes(new JoiValidationPipe(PaginationPrePurchaseOrderSchema))
  async findAll(
    @Query() paginationDto: PaginationPrePurchaseOrderDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
  ) {
    return this.prePurchaseOrderService.findAll(paginationDto, abacFilters);
  }

  @Get('summary')
  @Version('1')
  @ApiOperation({
    summary: 'Get pre-purchase orders summary with total and last 30 minutes count',
    description:
      'Retrieve both the total count of pre-purchase orders and the count created in the last 30 minutes based on Colombia timezone (America/Bogota) using Luxon for precise date handling with ABAC filtering applied',
  })
  @ApiResponse({
    status: 200,
    description: 'Summary retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalOrders: {
          type: 'number',
          description: 'Total number of pre-purchase orders',
          example: 150,
        },
        totalLastPrePurchaseOrders: {
          type: 'number',
          description: 'Number of pre-purchase orders created in the last 30 minutes',
          example: 3,
        },
        timeRange: {
          type: 'object',
          description: 'Time range information for the 30-minute calculation',
          properties: {
            from: {
              type: 'string',
              format: 'date-time',
              description: 'Start time of the 30-minute range',
              example: '2024-01-15T10:30:00.000Z',
            },
            to: {
              type: 'string',
              format: 'date-time',
              description: 'End time of the range',
              example: '2024-01-15T11:00:00.000Z',
            },
            timezone: {
              type: 'string',
              description: 'Timezone used for calculation (America/Bogota)',
              example: 'America/Bogota (UTC-5)',
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Error processing the request',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions to access pre-purchase orders',
  })
  async getOrdersSummary(@AbacFilter() abacFilters: AbacFilterInterface) {
    return this.prePurchaseOrderService.getOrdersSummary(abacFilters);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Get pre-purchase order by ID',
    description: 'Retrieve a specific pre-purchase order by its ID with all related data populated',
  })
  @ApiResponse({
    status: 200,
    description: 'Pre-purchase order retrieved successfully',
    type: PrePurchaseOrderByIdDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid ID format',
  })
  @ApiResponse({
    status: 404,
    description: 'Pre-purchase order not found',
  })
  @UsePipes(new JoiValidationPipe(PrePurchaseOrderIdSchema))
  async findById(
    @Param('id') id: string,
    @Query('companyId') companyId: string,
    @Query() subPaginationDto: SubPaginationPrePurchaseOrderDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
  ) {
    return this.prePurchaseOrderService.findById(id, companyId, subPaginationDto, abacFilters);
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({
    summary: 'Update pre-purchase order',
    description: 'Updates an existing pre-purchase order by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Pre-purchase order updated successfully',
    type: PrePurchaseOrder,
  })
  @UsePipes(new JoiValidationPipe(UpdatePrePurchaseOrderSchema))
  async update(
    @Param('id') id: string,
    @Body() updatePrePurchaseOrderDto: UpdatePrePurchaseOrderDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return await this.prePurchaseOrderService.update(id, updatePrePurchaseOrderDto, user?.id);
  }
}
