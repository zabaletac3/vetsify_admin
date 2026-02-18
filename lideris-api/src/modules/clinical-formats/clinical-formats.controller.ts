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
import { ApiTags, ApiOperation, ApiParam, ApiBody, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Request } from 'express';
import { CreateClinicalFormatDto } from '@shared/dtos/clinical-formats/create-clinical-format.dto';
import { UpdateClinicalFormatDto } from '@shared/dtos/clinical-formats/update-clinical-format.dto';
import { FilterClinicalFormatDto } from '@shared/dtos/clinical-formats/filter-clinical-format.dto';
import { ClinicalFormat } from '@shared/schemas/clinical-format.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';

import { ClinicalFormatsService } from './clinical-formats.service';
import {
  createClinicalFormatSchema,
  updateClinicalFormatSchema,
  filterClinicalFormatSchema,
} from './joi-validation';

@ApiTags('clinical-formats')
@Controller('clinical-formats')
export class ClinicalFormatsController {
  constructor(private readonly clinicalFormatsService: ClinicalFormatsService) {}

  @Post()
  @Version('1')
  @UsePipes(new JoiValidationPipe(createClinicalFormatSchema))
  @ApiOperation({
    summary: 'Create a new clinical format',
    description: 'Creates a new clinical format with the provided data',
  })
  @ApiBody({
    type: CreateClinicalFormatDto,
    description: 'Clinical format data',
    required: true,
  })
  @ApiResponse({
    status: 201,
    type: ClinicalFormat,
    description: 'Clinical format created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data or validation failed',
  })
  async create(@Body() createClinicalFormatDto: CreateClinicalFormatDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.clinicalFormatsService.create(createClinicalFormatDto, user.id);
  }

  @Get()
  @Version('1')
  @UsePipes(new JoiValidationPipe(filterClinicalFormatSchema))
  @ApiOperation({
    summary: 'Get all clinical formats',
    description: 'Retrieves a paginated list of all clinical formats with optional filters',
  })
  @ApiPaginatedResponse(ClinicalFormat)
  @ApiQuery({
    name: 'text',
    required: false,
    description: 'Search text in name, code, description or tags',
  })
  @ApiQuery({
    name: 'category',
    required: false,
    description: 'Filter by format category',
  })
  @ApiQuery({
    name: 'area',
    required: false,
    description: 'Filter by clinical area',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by format status',
  })
  @ApiQuery({
    name: 'isActive',
    required: false,
    description: 'Filter by active status',
  })
  @ApiQuery({
    name: 'tags',
    required: false,
    description: 'Filter by tags (comma separated)',
  })
  async findAll(
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: FilterClinicalFormatDto,
  ) {
    return this.clinicalFormatsService.findAll(paginationDto, filterDto);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Get clinical format by ID',
    description: 'Retrieves a specific clinical format by its ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormat,
    description: 'Clinical format found successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async findOne(@Param('id') id: string) {
    return this.clinicalFormatsService.findOne(id);
  }

  @Get('code/:code')
  @Version('1')
  @ApiOperation({
    summary: 'Get clinical format by code',
    description: 'Retrieves a specific clinical format by its code',
  })
  @ApiParam({
    name: 'code',
    description: 'Clinical format code',
    example: 'FEF-087',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormat,
    description: 'Clinical format found successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async findByCode(@Param('code') code: string) {
    return this.clinicalFormatsService.findByCode(code);
  }

  @Get('code/:code/history')
  @Version('1')
  @ApiOperation({
    summary: 'Get clinical format history by code',
    description: 'Retrieves all versions of a clinical format by its code',
  })
  @ApiParam({
    name: 'code',
    description: 'Clinical format code',
    example: 'FEF-087',
  })
  @ApiResponse({
    status: 200,
    type: [ClinicalFormat],
    description: 'Clinical format history retrieved successfully',
  })
  async getHistoryByCode(@Param('code') code: string) {
    return this.clinicalFormatsService.getHistoryByCode(code);
  }

  @Patch(':id')
  @Version('1')
  @UsePipes(new JoiValidationPipe(updateClinicalFormatSchema))
  @ApiOperation({
    summary: 'Update clinical format',
    description: 'Updates an existing clinical format',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiBody({
    type: UpdateClinicalFormatDto,
    description: 'Clinical format update data',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormat,
    description: 'Clinical format updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid data provided',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async update(
    @Param('id') id: string,
    @Body() updateClinicalFormatDto: UpdateClinicalFormatDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.clinicalFormatsService.update(id, updateClinicalFormatDto, user.id);
  }

  @Delete(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Delete clinical format',
    description: 'Soft deletes a clinical format',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormat,
    description: 'Clinical format deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async remove(@Param('id') id: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.clinicalFormatsService.remove(id, user.id);
  }

  @Patch(':id/activate')
  @Version('1')
  @ApiOperation({
    summary: 'Activate clinical format',
    description: 'Activates a clinical format',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormat,
    description: 'Clinical format activated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async activate(@Param('id') id: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.clinicalFormatsService.activate(id, user.id);
  }

  @Patch(':id/deactivate')
  @Version('1')
  @ApiOperation({
    summary: 'Deactivate clinical format',
    description: 'Deactivates a clinical format',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: ClinicalFormat,
    description: 'Clinical format deactivated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async deactivate(@Param('id') id: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.clinicalFormatsService.deactivate(id, user.id);
  }

  @Post(':id/version')
  @Version('1')
  @UsePipes(new JoiValidationPipe(createClinicalFormatSchema))
  @ApiOperation({
    summary: 'Create new version of clinical format',
    description: 'Creates a new version of an existing clinical format',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical format unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiBody({
    type: CreateClinicalFormatDto,
    description: 'New version data',
    required: true,
  })
  @ApiResponse({
    status: 201,
    type: ClinicalFormat,
    description: 'New version created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Clinical format not found',
  })
  async createVersion(
    @Param('id') id: string,
    @Body() createClinicalFormatDto: CreateClinicalFormatDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.clinicalFormatsService.createVersion(id, createClinicalFormatDto, user.id);
  }
}
