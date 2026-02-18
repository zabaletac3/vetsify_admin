import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { CreateClinicalFormatResponseDto } from '@shared/dtos/clinical-formats/create-clinical-format-response.dto';
import { ClinicalFormatResponse } from '@shared/schemas/clinical-format-response.schema';
import { FilterClinicalFormatResponseDto } from '@shared/dtos/clinical-formats/filter-clinical-format.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import PaginationDto from '@shared/dtos/pagination.dto';
import { Controller, Post, Version, UsePipes, Body, Get, Query, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';

import {
  createClinicalFormatResponseSchema,
  filterClinicalFormatResponseSchema,
} from './joi-validation';
import { ClinicalFormatsService } from './clinical-formats.service';

@ApiTags('clinical-formats')
@Controller('clinical-formats-response')
export class ClinicalFormatsResponseController {
  constructor(private readonly clinicalFormatsService: ClinicalFormatsService) {}

  @Post()
  @Version('1')
  @UsePipes(new JoiValidationPipe(createClinicalFormatResponseSchema))
  @ApiOperation({
    summary: 'Create a new clinical format response',
    description: 'Creates a new clinical format response with the provided data',
  })
  @ApiResponse({
    status: 201,
    type: ClinicalFormatResponse,
    description: 'Clinical format response created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data or validation failed',
  })
  async createResponse(@Body() createClinicalFormatResponseDto: CreateClinicalFormatResponseDto) {
    return this.clinicalFormatsService.createResponse(createClinicalFormatResponseDto);
  }

  @Get()
  @Version('1')
  @UsePipes(new JoiValidationPipe(filterClinicalFormatResponseSchema))
  @ApiOperation({
    summary: 'Get all clinical format responses',
    description:
      'Retrieves a paginated list of all clinical format responses with optional filters',
  })
  @ApiPaginatedResponse(ClinicalFormatResponse)
  @ApiQuery({
    name: 'text',
    required: false,
    description:
      'Search text in event number, document number, admission number, full name, created by user, format code, name, description, category, area',
  })
  @ApiQuery({
    name: 'eventNumber',
    required: false,
    description: 'Filter by event number',
  })
  @ApiQuery({
    name: 'documentNumber',
    required: false,
    description: 'Filter by document number',
  })
  @ApiQuery({
    name: 'admissionNumber',
    required: false,
    description: 'Filter by admission number',
  })
  @ApiQuery({
    name: 'createdByUser',
    required: false,
    description: 'Filter by created by user',
  })
  async findAll(
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: FilterClinicalFormatResponseDto,
  ) {
    return this.clinicalFormatsService.findAllResponses(paginationDto, filterDto);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Get clinical format response by ID',
    description: 'Retrieves a specific clinical format response by its ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format response unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormatResponse,
    description: 'Clinical format response found successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format response not found',
  })
  async findOne(@Param('id') id: string) {
    return this.clinicalFormatsService.findOneResponse(id);
  }
}
