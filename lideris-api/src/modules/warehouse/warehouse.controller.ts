import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Version,
  UsePipes,
} from '@nestjs/common';
import PaginationDto from '@shared/dtos/pagination.dto';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Warehouse } from '@shared/schemas/warehouse.schema';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { CreateWarehouseDto } from '../../shared/dtos/warehouse/create-warehouse.dto';
import { UpdateWarehouseDto } from '../../shared/dtos/warehouse/update-warehouse.dto';

import { WarehouseService } from './warehouse.service';
import { createWarehouseSchema, updateWarehouseSchema } from './joiValidation';

@ApiTags('warehouse')
@Controller('warehouse')
@ApiBearerAuth()
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Version('1')
  @ApiOperation({ summary: 'Create a warehouse' })
  @ApiOkResponse({ type: Warehouse, status: 201, description: 'Warehouse created successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid input data' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid token or missing authentication',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - User does not have required permissions' })
  @UsePipes(new JoiValidationPipe(createWarehouseSchema))
  @Post()
  create(@Body() createWarehouseDto: CreateWarehouseDto) {
    return this.warehouseService.create(createWarehouseDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get all warehouses' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid input data' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid token or missing authentication',
  })
  @ApiPaginatedResponse(Warehouse)
  @ApiQuery({
    name: 'companyId',
    type: String,
    required: true,
    description: 'The company id',
  })
  @ApiQuery({
    name: 'pagination',
    type: PaginationDto,
    required: true,
    description: 'The pagination',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - User does not have required permissions' })
  @Get()
  findAll(@Query() pagination: PaginationDto, @Query('companyId') companyId: string) {
    return this.warehouseService.findAll(pagination, companyId);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get a warehouse by id' })
  @ApiOkResponse({ type: Warehouse, status: 200, description: 'Warehouse retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid input data' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid token or missing authentication',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - User does not have required permissions' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.warehouseService.findOne(id);
  }

  @Version('1')
  @ApiOperation({ summary: 'Update a warehouse' })
  @ApiOkResponse({ type: Warehouse, status: 200, description: 'Warehouse updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid input data' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid token or missing authentication',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - User does not have required permissions' })
  @UsePipes(new JoiValidationPipe(updateWarehouseSchema))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateWarehouseDto: UpdateWarehouseDto) {
    return this.warehouseService.update(id, updateWarehouseDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Delete a warehouse' })
  @ApiOkResponse({ type: Warehouse, status: 200, description: 'Warehouse deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid input data' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid token or missing authentication',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - User does not have required permissions' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.warehouseService.remove(id);
  }
}
