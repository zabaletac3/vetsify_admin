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
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { ProductCategory } from '@shared/schemas/product-category.schema';

import { UpdateProductCategoryDto } from '../../shared/dtos/products/update-product-category.dto';
import { CreateProductCategoryDto } from '../../shared/dtos/products/create-product-category.dto';

import { ProductsCategoryService } from './products-category.service';
import { createProductCategorySchema, updateProductCategorySchema } from './joiValidation';

@ApiTags('products')
@Controller('products-categories')
@ApiBearerAuth()
export class ProductsCategoryController {
  constructor(private readonly categoryService: ProductsCategoryService) {}

  @Version('1')
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({ status: 201, description: 'The category has been successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(createProductCategorySchema))
  @Post()
  create(@Body() createCategoryDto: CreateProductCategoryDto) {
    return this.categoryService.create(createCategoryDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get all categories' })
  @ApiPaginatedResponse(ProductCategory)
  @ApiResponse({ status: 200, description: 'The categories have been successfully retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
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
  @Get()
  findAll(@Query('companyId') companyId: string, @Query() pagination: PaginationDto) {
    return this.categoryService.findAll(companyId, pagination);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get a category by ID' })
  @ApiResponse({ status: 200, description: 'The category has been successfully retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.categoryService.findById(id);
  }

  @Version('1')
  @ApiOperation({ summary: 'Update a category by ID' })
  @ApiResponse({ status: 200, description: 'The category has been successfully updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(updateProductCategorySchema))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCategoryDto: UpdateProductCategoryDto) {
    return this.categoryService.update(id, updateCategoryDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Delete a category by ID' })
  @ApiResponse({ status: 200, description: 'The category has been successfully deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoryService.remove(id);
  }
}
