import {
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UsePipes,
  Version,
  Controller,
} from '@nestjs/common';
import PaginationDto from '@shared/dtos/pagination.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Product } from '@shared/schemas/product.schema';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { CreateProductDto } from '../../shared/dtos/products/create-product.dto';
import { UpdateProductDto } from '../../shared/dtos/products/update-product.dto';
import { QueryProductDto } from '../../shared/dtos/products/query.dto';

import { createProductSchema, searchProductSchema, updateProductSchema } from './joiValidation';
import { ProductsService } from './products.service';

@ApiTags('products')
@Controller('products')
@ApiBearerAuth()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Version('1')
  @ApiOperation({
    summary: 'Create a new product',
    description:
      'Create a new product with the given data. If you send a quantity greater than 0, both warehouseId and departmentId are required',
  })
  @ApiOkResponse({
    status: 201,
    type: Product,
    description: 'The product has been successfully created.',
  })
  @ApiResponse({
    status: 400,
    description: `
    Possible errors:
    - Bad Request: Field already exists.
    - Bad Request: Field is required.
    `,
  })
  @ApiResponse({
    status: 404,
    description: `
    Possible errors:  
    - Not Found: Category not found.
    - Not Found: Company not found.
    - Not Found: Department not found.
    - Not Found: Warehouse not found.
    - Not Found: Slot not found.
  `,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(createProductSchema))
  @Post()
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Search for products' })
  @ApiPaginatedResponse(Product)
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(searchProductSchema))
  @Post('search')
  search(@Body() query: QueryProductDto, @Query() pagination: PaginationDto) {
    return this.productsService.search(query, pagination);
  }

  @Version('1')
  @ApiOperation({ summary: 'Search products with text and pagination' })
  @ApiPaginatedResponse(Product)
  @ApiQuery({
    name: 'companyId',
    type: String,
    required: true,
    description: 'The company id',
  })
  @ApiQuery({
    name: 'search',
    type: String,
    required: false,
    description: 'Search term for products (name, brand, description, etc.)',
  })
  @ApiQuery({
    name: 'type',
    type: String,
    required: false,
    description: 'Filter by product type (product or service)',
    enum: ['product', 'service'],
    example: 'product',
  })
  @ApiQuery({
    name: 'skip',
    type: Number,
    required: false,
    description: 'Number of items to skip',
    example: 0,
  })
  @ApiQuery({
    name: 'limit',
    type: Number,
    required: false,
    description: 'Number of items to return',
    example: 10,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get('search')
  searchProducts(
    @Query('companyId') companyId: string,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('skip') skip?: number,
    @Query('limit') limit?: number,
  ) {
    return this.productsService.searchProducts(companyId, { search, type, skip, limit });
  }

  @Version('1')
  @ApiOperation({ summary: 'Get all products' })
  @ApiPaginatedResponse(Product)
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
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get()
  findAll(@Query() pagination: PaginationDto, @Query('companyId') companyId: string) {
    return this.productsService.findAll(pagination, companyId);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get a product by id' })
  @ApiOkResponse({
    status: 200,
    type: Product,
    description: 'The product has been successfully retrieved.',
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Version('1')
  @ApiOperation({ summary: 'Update a product by id' })
  @ApiOkResponse({
    status: 200,
    type: Product,
    description: 'The product has been successfully updated.',
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(updateProductSchema))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Delete a product by id' })
  @ApiOkResponse({
    status: 200,
    description: 'The product has been successfully deleted.',
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
