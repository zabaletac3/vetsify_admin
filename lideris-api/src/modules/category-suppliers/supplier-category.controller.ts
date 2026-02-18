import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UsePipes,
  Version,
} from '@nestjs/common';
import { ApiTags, ApiQuery, ApiOperation } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { CreateSupplierCategoryDto } from '@shared/dtos/category-suppliers/create-supplier-category.dto';
import { UpdateSupplierCategoryDto } from '@shared/dtos/category-suppliers/update-supplier-category.dto';
import { CategoryStatus, CategoryType } from '@shared/enum/categories-suppliers.enum';
import PaginationDto from '@shared/dtos/pagination.dto';

import { createSupplierCategorySchema, updateSupplierCategorySchema } from './joiValidation';
import { SupplierCategoryService } from './supplier-category.service';

@ApiTags('suppliers')
@Controller('suppliers')
export class SupplierCategoriesWithHyphenController {
  constructor(private readonly service: SupplierCategoryService) {}

  @Version('1')
  @Post('categories')
  @ApiOperation({ summary: 'Create a new supplier category' })
  @UsePipes(new JoiValidationPipe(createSupplierCategorySchema))
  create(@Body() dto: CreateSupplierCategoryDto) {
    return this.service.create(dto);
  }

  @Version('1')
  @Get(':companyId/categories')
  @ApiOperation({ summary: 'Get all supplier categories with supplier count' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of elements per page' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: CategoryStatus,
    description: 'Category status',
  })
  @ApiQuery({ name: 'type', required: false, enum: CategoryType, description: 'category type' })
  findAll(
    @Query() pagination: PaginationDto,
    @Query('search') search: string,
    @Query('companyId') companyId: string,
  ) {
    return this.service.findAll(pagination, search, companyId);
  }

  @Version('1')
  @Get('categories/:id')
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Version('1')
  @Get('categories/:id/suppliers')
  @ApiOperation({ summary: 'Get suppliers assigned to a category' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of elements per page' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  findSuppliersAssignedToCategory(
    @Param('id') id: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search?: string,
  ) {
    const parsedPage = parseInt(page as any, 10) || 1;
    const parsedLimit = parseInt(limit as any, 10) || 10;

    return this.service.findSuppliersAssignedToCategory(id, parsedPage, parsedLimit, search);
  }

  @Version('1')
  @Patch('categories/:id')
  @ApiOperation({ summary: 'Update an existing supplier category' })
  @UsePipes(new JoiValidationPipe(updateSupplierCategorySchema))
  update(@Param('id') id: string, @Body() dto: UpdateSupplierCategoryDto) {
    return this.service.update(id, dto);
  }

  @Version('1')
  @Delete('categories/:id')
  @ApiOperation({ summary: 'Delete a supplier category' })
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
