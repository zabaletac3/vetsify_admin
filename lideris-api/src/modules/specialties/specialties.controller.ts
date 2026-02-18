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
import { CreateSpecialtyDto } from '@shared/dtos/specialty/create-specialty.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationDto from '@shared/dtos/pagination.dto';
import { UpdateSpecialtyDto } from '@shared/dtos/specialty/update-specialty.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { Specialty } from '@shared/schemas/specialty.schema';

import { SpecialtiesService } from './specialties.service';
import { createSpecialtyValidation, updateSpecialtyValidation } from './joiValidation';

@ApiTags('specialties')
@Controller('specialties')
@ApiBearerAuth()
export class SpecialtiesController {
  constructor(private readonly specialtiesService: SpecialtiesService) {}

  /**
   * Create new specialty
   * @param createSpecialtyDto
   * @returns Specialty
   */
  @Version('1')
  @ApiOperation({ summary: 'Create a new specialty' })
  @ApiResponse({ status: 201, description: 'The specialty has been successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(createSpecialtyValidation))
  @Post()
  create(@Body() createSpecialtyDto: CreateSpecialtyDto) {
    return this.specialtiesService.create(createSpecialtyDto);
  }

  /**
   * Get all specialties by company
   * @param pagination
   * @param companyId
   * @returns [Specialty]
   */
  @Version('1')
  @ApiOperation({ summary: 'Get all specialties' })
  @ApiQuery({
    name: 'paginationDto',
    type: PaginationDto,
    required: true,
  })
  @ApiQuery({
    name: 'companyId',
    type: String,
    required: true,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get()
  @ApiPaginatedResponse(Specialty)
  findAll(@Query() pagination: PaginationDto, @Query('companyId') companyId: string) {
    return this.specialtiesService.findAll(companyId, pagination);
  }

  /**
   * Get specialty by Id
   * @param id
   * @returns Specialty
   */
  @Version('1')
  @ApiOperation({ summary: 'Get a specialty by ID' })
  @ApiResponse({ status: 200, description: 'The specialty has been successfully retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.specialtiesService.findOne(id);
  }

  /**
   * Update specialty by ID
   * @param id
   * @param updateSpecialtyDto
   * @returns Specialty
   */
  @Version('1')
  @ApiOperation({ summary: 'Update a specialty by ID' })
  @ApiResponse({ status: 200, description: 'The specialty has been successfully updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(updateSpecialtyValidation))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateSpecialtyDto: UpdateSpecialtyDto) {
    return this.specialtiesService.update(id, updateSpecialtyDto);
  }

  /**
   * Remove specialty by Id
   * @param id
   * @returns void
   */
  @Version('1')
  @ApiOperation({ summary: 'Delete a specialty by ID' })
  @ApiResponse({ status: 200, description: 'The specialty has been successfully deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.specialtiesService.remove(id);
  }
}
