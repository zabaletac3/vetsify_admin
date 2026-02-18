import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UsePipes,
  Version,
} from '@nestjs/common';
import { ApiTags, ApiBody, ApiResponse, ApiOperation, ApiQuery, ApiParam } from '@nestjs/swagger';
import { CreatePurchaseRequestDto } from '@shared/dtos/purchase-request/create-purchase-request.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import PaginationPurchaseRequestDto from '@shared/dtos/purchase-request/pagination-purchase-request.dto';
import { Request } from 'express';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { UpdatePurchaseRequestDto } from '@shared/dtos/purchase-request/update-purchase-request.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { PurchaseRequestFilterDto } from '@shared/dtos/purchase-request/purchase-request-filter.dto';
import { PurchaseRequestDashboardDto } from '@shared/dtos/purchase-request/purchase-request-dashboard.dto';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';
import { SearchDto } from '@shared/dtos/search.dto';
import { SearchProductServiceResponseDto } from '@shared/dtos/purchase-request/search-product-service.dto';
import { CreateProductOrServiceDto } from '@shared/dtos/purchase-request/create-product-service.dto';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { AbacFilter } from '@shared/decorators/abac-filter.decorator';

import {
  CreateProductOrServiceSchema,
  CreatePurchaseRequestSchema,
  PurchaseRequestFilterSchema,
  UpdatePurchaseRequestSchema,
} from './joiValidation';
import { PurchaseRequestsService } from './purchase-requests.service';
import { PurchaseRequestDashboardService } from './purchase-request-dashboard.service';

@ApiTags('purchase-requests')
@Controller('purchase-requests')
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class PurchaseRequestsController {
  constructor(
    private readonly purchaseRequestsService: PurchaseRequestsService,
    private readonly purchaseRequestDashboardService: PurchaseRequestDashboardService,
  ) {}

  @Version('1')
  @Post()
  @ApiOperation({
    summary: 'Create purchase request',
    description: 'Creates a new purchase request in the system',
  })
  @ApiBody({
    type: CreatePurchaseRequestDto,
    description: 'Purchase request data',
  })
  @ApiResponse({
    status: 201,
    description: 'Purchase request created successfully',
    type: PurchaseRequest,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(CreatePurchaseRequestSchema))
  async create(@Body() createPurchaseRequestDto: CreatePurchaseRequestDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.purchaseRequestsService.create(createPurchaseRequestDto, user?.id);
  }

  @Version('1')
  @Post('product-or-service')
  @ApiOperation({
    summary: 'Create a new product or service for purchase request',
    description: 'Creates a new product or service for purchase request',
  })
  @ApiBody({
    type: CreateProductOrServiceDto,
    description: 'Product or service data',
  })
  @ApiResponse({
    status: 201,
    description: 'Product or service created successfully',
    type: SearchProductServiceResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(CreateProductOrServiceSchema))
  async createProductOrService(@Body() createProductOrServiceDto: CreateProductOrServiceDto) {
    return this.purchaseRequestsService.createPurchaseRequestProductOrService(
      createProductOrServiceDto,
    );
  }

  @Version('1')
  @Get(':id')
  @ApiOperation({
    summary: 'Get purchase request by ID',
    description: 'Retrieves a specific purchase request by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase request found',
    type: PurchaseRequest,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase request not found',
  })
  async findOne(@Param('id') id: string) {
    return this.purchaseRequestsService.findById(id);
  }

  @Version('1')
  @Get('company/:companyId')
  @ApiOperation({
    summary: 'Get all purchase requests',
    description: 'Retrieves a paginated list of purchase requests',
  })
  @ApiPaginatedResponse(PurchaseRequest)
  async findAll(
    @Param('companyId') companyId: string,
    @AbacFilter() abacFilters: AbacFilterInterface,
    @Query() paginationPurchaseRequestDto: PaginationPurchaseRequestDto,
  ) {
    console.log('Llego al controller');

    return this.purchaseRequestsService.findAll(
      companyId,
      abacFilters,
      paginationPurchaseRequestDto,
    );
  }

  @Version('1')
  @Get('company/:companyId/search-products-services')
  @ApiOperation({
    summary: 'Search products and services',
    description: 'Searches for products and services',
  })
  @ApiPaginatedResponse(SearchProductServiceResponseDto)
  async searchProductsAndServices(
    @Query() searchDto: SearchDto,
    @Param('companyId') companyId: string,
  ) {
    return this.purchaseRequestsService.getProductsAndServicesSearch(companyId, searchDto);
  }

  @Version('1')
  @Get('dashboard/metrics')
  @ApiOperation({
    summary: 'Get purchase request metrics',
    description: 'Retrieves purchase request metrics',
  })
  @ApiQuery({
    type: PurchaseRequestFilterDto,
    description: 'Purchase request filter',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase request metrics retrieved successfully',
    type: PurchaseRequestDashboardDto,
  })
  @UsePipes(new JoiValidationPipe(PurchaseRequestFilterSchema))
  async getPurchaseRequestMetrics(
    @Query() purchaseRequestFilterDto: PurchaseRequestFilterDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
  ) {
    return this.purchaseRequestDashboardService.getPurchaseRequestMetrics(
      purchaseRequestFilterDto,
      abacFilters,
    );
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({
    summary: 'Update purchase request',
    description: 'Updates an existing purchase request by its ID',
  })
  @ApiBody({
    type: UpdatePurchaseRequestDto,
    description: 'Updated purchase request data',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase request updated successfully',
    type: PurchaseRequest,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase request not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(UpdatePurchaseRequestSchema))
  async update(
    @Param('id') id: string,
    @Body() updatePurchaseRequestDto: UpdatePurchaseRequestDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.purchaseRequestsService.update(id, updatePurchaseRequestDto, user?.id);
  }

  @Version('1')
  @Delete('product-or-service/:id')
  @ApiQuery({
    name: 'type',
    type: String,
    enum: PurchaseItemType,
    description: 'Purchase item type',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'Product or service ID',
  })
  @ApiOperation({
    summary: 'Delete product or service',
    description: 'Deletes a product or service by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Product or service deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Product or service not found',
  })
  async deleteProductOrService(@Param('id') id: string, @Query('type') type: PurchaseItemType) {
    console.log('llegando al patch');

    return this.purchaseRequestsService.deleteProductOrService(id, type);
  }

  @Version('1')
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete purchase request',
    description: 'Deletes a purchase request by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase request deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase request not found',
  })
  async delete(@Param('id') id: string) {
    return this.purchaseRequestsService.delete(id);
  }
}
