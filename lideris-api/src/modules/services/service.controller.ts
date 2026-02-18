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
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationDto from '@shared/dtos/pagination.dto';
import { UpdateServiceDto } from '@shared/dtos/services/update-service.dto';
import { CreateServiceDto } from '@shared/dtos/services/create-service.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { Service } from '@shared/schemas/service.schema';

import { createServiceSchema, updateServiceSchema } from './joiValidation';
import { ServiceService } from './service.service';

@ApiTags('services')
@Controller('services')
@ApiBearerAuth()
export class ServiceController {
  constructor(private readonly serviceService: ServiceService) {}

  /**
   * Create new service
   * @param CreateServiceDto
   * @returns Service
   */
  @Version('1')
  @ApiOperation({ summary: 'Create a new service' })
  @ApiResponse({ status: 201, description: 'The service has been successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiBody({
    type: CreateServiceDto,
    description: 'Create a new service (medical or non-medical)',
    examples: {
      nonMedical: {
        summary: 'Non-medical service',
        value: {
          name: 'Mantenimiento de equipo de rayos X',
          description: 'Revisión y ajuste preventivo del equipo de imágenes',
          categoryServiceId: '665f3305ec3f3f2d8c9f621a',
          serviceType: 'technical',
          isMedicalProcedure: false,
          procedureType: 'maintenance',
          levelOfComplexity: 'medium',
          isBillable: true,
          ivaExempt: false,
          isExternal: true,
          estimatedTime: '2 horas',
          requirements: 'Equipo debe estar apagado',
          checklists: ['Desconectar equipo', 'Verificar calibración'],
          includedMaterials: [{ name: 'Destornillador', description: 'Herramienta estándar' }],
          excludedMaterials: [],
          executionLocation: ['internal'],
          requiresScheduling: true,
          responsibleProfessionalType: ['technician'],
          companyId: '665f3323ec3f3f2d8c9f621c',
        },
      },
    },
  })
  @UsePipes(new JoiValidationPipe(createServiceSchema))
  @Post()
  create(@Body() createServiceDto: CreateServiceDto) {
    return this.serviceService.create(createServiceDto);
  }

  /**
   * Get all services by company
   * @param pagination
   * @param companyId
   * @returns [Service]
   */
  @Version('1')
  @ApiOperation({ summary: 'Get all services' })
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
  @ApiPaginatedResponse(Service)
  @ApiResponse({ status: 200, description: 'The services have been successfully retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get()
  findAll(@Query() pagination: PaginationDto, @Query('companyId') companyId: string) {
    return this.serviceService.findAll(companyId, pagination);
  }

  @Version('1')
  @ApiOperation({ summary: 'Search services with text and pagination' })
  @ApiPaginatedResponse(Service)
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
    description: 'Search term for services (name, description, code, etc.)',
  })
  @ApiQuery({
    name: 'type',
    type: String,
    required: false,
    description: 'Filter by service type (product or service)',
    enum: ['product', 'service'],
    example: 'service',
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
  searchServices(
    @Query('companyId') companyId: string,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('skip') skip?: number,
    @Query('limit') limit?: number,
  ) {
    return this.serviceService.searchServices(companyId, { search, type, skip, limit });
  }

  /**
   * Get service by id
   * @param id
   * @returns Service
   */
  @Version('1')
  @ApiOperation({ summary: 'Get a service by ID' })
  @ApiResponse({ status: 200, description: 'The service has been successfully retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.serviceService.findOne(id);
  }

  /**
   * Update service by Id
   * @param id
   * @param updateServiceDto
   * @returns Service
   */
  @Version('1')
  @ApiOperation({ summary: 'Update a specialty by ID' })
  @ApiResponse({ status: 200, description: 'The specialty has been successfully updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(updateServiceSchema))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateServiceDto: UpdateServiceDto) {
    return this.serviceService.update(id, updateServiceDto);
  }

  /**
   * Remove service by Id
   * @param id
   * @returns void
   */
  @Version('1')
  @ApiOperation({ summary: 'Delete a service by ID' })
  @ApiResponse({ status: 200, description: 'The service has been successfully deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.serviceService.remove(id);
  }
}
