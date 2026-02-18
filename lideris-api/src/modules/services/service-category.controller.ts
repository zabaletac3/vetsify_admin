import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
  Version,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import PaginationDto from '@shared/dtos/pagination.dto';
import { CreateServiceCategoryDto } from '@shared/dtos/services/create-service-category.dto';
import { UpdateServiceCategoryDto } from '@shared/dtos/services/update-service-category.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { ServiceCategory } from '@shared/schemas/service-category.schema';

import { ServiceCategoryService } from './service-category.service';
import { createServiceCategorySchema, updateServiceCategorySchema } from './joiValidation';

@ApiTags('services')
@Controller('services')
@ApiBearerAuth()
export class ServiceCategoryController {
  constructor(private readonly serviceCategoryService: ServiceCategoryService) {}

  @Version('1')
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({ status: 201, description: 'The category has been successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(createServiceCategorySchema))
  @Post('categories')
  create(@Body() createServiceCategoryDto: CreateServiceCategoryDto) {
    return this.serviceCategoryService.create(createServiceCategoryDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get all categories' })
  @ApiPaginatedResponse(ServiceCategory)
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
  @Get(':companyId/categories')
  findAll(@Query() pagination: PaginationDto, @Param('companyId') companyId: string) {
    return this.serviceCategoryService.findAll(companyId, pagination);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get a category by ID' })
  @ApiResponse({ status: 200, description: 'The category has been successfully retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get('categories/:id')
  findOne(@Param('id') id: string) {
    return this.serviceCategoryService.findOne(id);
  }

  @Version('1')
  @ApiOperation({ summary: 'Update a category by ID' })
  @ApiResponse({ status: 200, description: 'The category has been successfully updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(updateServiceCategorySchema))
  @Patch('categories/:id')
  update(@Param('id') id: string, @Body() updateCategoryDto: UpdateServiceCategoryDto) {
    return this.serviceCategoryService.update(id, updateCategoryDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Delete a category by ID' })
  @ApiResponse({ status: 200, description: 'The category has been successfully deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete('categories/:id')
  remove(@Param('id') id: string) {
    return this.serviceCategoryService.remove(id);
  }
}
