import {
  Controller,
  Post,
  Delete,
  Body,
  Param,
  Version,
  Patch,
  UsePipes,
  Query,
  Get,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import CreateCompanyDto from '@shared/dtos/companies/create-company.dto';
import { Company } from '@shared/schemas/company.schema';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import CreateDepartmentDto from '@shared/dtos/companies/create-deparment.dto';
import CreatePositionDto from '@shared/dtos/companies/create-position.dto';
import { Department } from '@shared/schemas/deparment.schema';
import { Position } from '@shared/schemas/position.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { UpdateCompanyDto } from '@shared/dtos/companies/update-company.dto';
import { Types } from 'mongoose';
import UpdatePositionDto from '@shared/dtos/companies/update-position.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import AddOrRemoveParentScopeDto from '@shared/dtos/companies/add-or-remove-parent-scope.dto';
import { SearchDto } from '@shared/dtos/search.dto';
import { PositionFilterDto } from '@shared/dtos/position-filter.dto';

import { CompaniesService } from './companies.service';
import { DepartmentsService } from './deparments.service';
import { PositionsService } from './positions.service';
import {
  createCompanySchema,
  CreateDepartmentSchema,
  CreatePositionSchema,
  updateCompanySchema,
  UpdatePositionSchema,
} from './joiValidation';

@ApiTags('companies')
@Controller('companies')
@ApiBearerAuth()
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private readonly departmentsService: DepartmentsService,
    private readonly positionsService: PositionsService,
  ) {}

  /**
   * Create a new company
   * @param createCompanyDto The company data
   */
  @Version('1')
  @Post()
  @UsePipes(new JoiValidationPipe(createCompanySchema))
  @ApiOperation({
    summary: 'Create company',
    description: 'Creates a new company in the system',
  })
  @ApiResponse({
    status: 201,
    description: 'Company created successfully',
    type: Company,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  async createCompany(@Body() createCompanyDto: CreateCompanyDto) {
    return await this.companiesService.createCompany(createCompanyDto);
  }

  /**
   * Get all companies
   */
  @Version('1')
  @Get()
  @ApiOperation({
    summary: 'Get all companies',
    description: 'Retrieves a list of all active companies',
  })
  @ApiQuery({
    name: 'pagination',
    description: 'Pagination',
    required: false,
    type: PaginationDto,
  })
  @ApiPaginatedResponse(Company)
  @ApiResponse({
    status: 204,
    description: 'No companies found',
  })
  async getAllCompanies(@Query() pagination: PaginationDto) {
    return await this.companiesService.findAllCompanies(pagination);
  }

  /**
   * Get company by id
   * @param id Company ID
   */
  @Version('1')
  @Get(':id')
  @ApiOperation({
    summary: 'Get company by ID',
    description: 'Retrieves a specific company by its ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Company found',
    type: Company,
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async getCompanyById(@Param('id') id: string) {
    return await this.companiesService.findCompanyById(id);
  }

  /**
   * Update company
   * @param id Company ID
   * @param updateCompanyDto Updated company data
   */
  @Version('1')
  @Patch(':id')
  @UsePipes(new JoiValidationPipe(updateCompanySchema))
  @ApiOperation({
    summary: 'Update company',
    description: 'Updates an existing company by its ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Company updated successfully',
    type: Company,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async updateCompany(@Param('id') id: string, @Body() updateCompanyDto: UpdateCompanyDto) {
    return await this.companiesService.updateCompany(id, updateCompanyDto);
  }

  /**
   * Delete company
   * @param id Company ID
   */
  @Version('1')
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete company',
    description: 'Soft deletes a company by its ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Company deleted successfully',
    type: Company,
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async deleteCompany(@Param('id') id: string) {
    return await this.companiesService.deleteCompany(id);
  }

  /**
   * Create a new position in a company
   */
  @Version('1')
  @Post(':companyId/positions')
  @UsePipes(new JoiValidationPipe(CreatePositionSchema))
  @ApiOperation({
    summary: 'Create position',
    description: 'Creates a new position in a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 201,
    description: 'Position created successfully',
    type: Position,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async createPosition(
    @Param('companyId') companyId: string,
    @Body() createPositionDto: CreatePositionDto,
  ) {
    return await this.positionsService.createPosition(companyId, createPositionDto);
  }

  /**
   * Create a new department in a company
   */
  @Version('1')
  @Post(':companyId/departments')
  @UsePipes(new JoiValidationPipe(CreateDepartmentSchema))
  @ApiOperation({
    summary: 'Create department',
    description: 'Creates a new department in a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 201,
    description: 'Department created successfully',
    type: Department,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async createDepartment(
    @Param('companyId') companyId: string,
    @Body() createDepartmentDto: CreateDepartmentDto,
  ) {
    return await this.departmentsService.createDepartment({
      ...createDepartmentDto,
      companyId,
    });
  }

  /**
   * Get all positions in a company
   */
  @Version('1')
  @Get(':companyId/positions')
  @ApiOperation({
    summary: 'Get all positions',
    description: 'Retrieves a list of all positions in a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiQuery({
    name: 'departmentId',
    description: 'Department ID to filter positions',
    required: false,
    type: String,
  })
  @ApiPaginatedResponse(Position)
  @ApiResponse({
    status: 204,
    description: 'No positions found',
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async getCompanyPositions(
    @Param('companyId') companyId: string,
    @Query() searchAndPaginationDto: SearchDto,
    @Query() positionFilterDto: PositionFilterDto,
  ) {
    return await this.positionsService.findAllPositionsByCompanyId(
      companyId,
      searchAndPaginationDto,
      positionFilterDto,
    );
  }

  @Version('1')
  @Get(':companyId/positions/:positionId')
  @ApiOperation({
    summary: 'Get position by ID',
    description: 'Retrieves a specific position by its ID',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiParam({
    name: 'positionId',
    description: 'Position ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Position found',
    type: Position,
  })
  @ApiResponse({
    status: 404,
    description: 'Company or position not found',
  })
  async getPositionById(
    @Param('companyId') companyId: string,
    @Param('positionId') positionId: string,
  ) {
    return await this.positionsService.findPositionById(positionId);
  }

  /**
   * Get all departments in a company
   */
  @Version('1')
  @Get(':companyId/departments')
  @ApiOperation({
    summary: 'Get all departments',
    description: 'Retrieves a list of all departments in a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiQuery({
    name: 'pagination',
    description: 'Pagination',
    required: false,
    type: PaginationDto,
  })
  @ApiPaginatedResponse(Department)
  @ApiResponse({
    status: 204,
    description: 'No departments found',
  })
  @ApiResponse({
    status: 404,
    description: 'Company not found',
  })
  async getCompanyDepartments(
    @Param('companyId') companyId: string,
    @Query() pagination: PaginationDto,
  ) {
    return await this.departmentsService.findAllDepartmentsByCompanyId(companyId, pagination);
  }

  /**
   * Update position in a company
   */
  @Version('1')
  @Patch(':companyId/positions/:positionId')
  @UsePipes(new JoiValidationPipe(UpdatePositionSchema))
  @ApiOperation({
    summary: 'Update position',
    description: 'Updates an existing position in a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiParam({
    name: 'positionId',
    description: 'Position ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Position updated successfully',
    type: Position,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Company or position not found',
  })
  async updatePosition(
    @Param('companyId') companyId: string,
    @Param('positionId') positionId: string,
    @Body() updatePositionDto: UpdatePositionDto,
  ) {
    return await this.positionsService.updatePosition(positionId, {
      ...updatePositionDto,
    });
  }

  /**
   * Update department in a company
   */
  @Version('1')
  @Patch(':companyId/departments/:departmentId')
  @UsePipes(new JoiValidationPipe(CreateDepartmentSchema))
  @ApiOperation({
    summary: 'Update department',
    description: 'Updates an existing department in a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiParam({
    name: 'departmentId',
    description: 'Department ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Department updated successfully',
    type: Department,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Company or department not found',
  })
  async updateDepartment(
    @Param('companyId') companyId: string,
    @Param('departmentId') departmentId: string,
    @Body() updateDepartmentDto: CreateDepartmentDto,
  ) {
    return await this.departmentsService.updateDepartment(departmentId, {
      ...updateDepartmentDto,
      companyId,
    });
  }

  /**
   * Delete position from a company
   */
  @Version('1')
  @Delete(':companyId/positions/:positionId')
  @ApiOperation({
    summary: 'Delete position',
    description: 'Deletes a position from a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiParam({
    name: 'positionId',
    description: 'Position ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Position deleted successfully',
    type: Position,
  })
  @ApiResponse({
    status: 404,
    description: 'Company or position not found',
  })
  async deletePosition(
    @Param('companyId') companyId: string,
    @Param('positionId') positionId: string,
  ) {
    return await this.positionsService.deletePosition(positionId);
  }

  /**
   * Add or remove a parent from a position
   */
  @Version('1')
  @Patch('positions/:positionId/add-or-remove-parent-scope')
  @ApiOperation({
    summary: 'Add or remove a parent from a position',
  })
  @ApiResponse({
    status: 200,
    description: 'Parent added or removed successfully',
    type: Position,
  })
  @ApiResponse({
    status: 404,
    description: 'Company or position not found',
  })
  async addOrRemoveParent(
    @Param('positionId') positionId: string,
    @Body() addOrRemoveParentDto: AddOrRemoveParentScopeDto,
  ) {
    return await this.positionsService.addOrRemoveParentScope(positionId, addOrRemoveParentDto);
  }

  /**
   * Delete department from a company
   */
  @Version('1')
  @Delete(':companyId/departments/:departmentId')
  @ApiOperation({
    summary: 'Delete department',
    description: 'Deletes a department from a company',
  })
  @ApiParam({
    name: 'companyId',
    description: 'Company ID',
    required: true,
    type: String,
  })
  @ApiParam({
    name: 'departmentId',
    description: 'Department ID',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Department deleted successfully',
    type: Department,
  })
  @ApiResponse({
    status: 404,
    description: 'Company or department not found',
  })
  async deleteDepartment(
    @Param('companyId') companyId: string,
    @Param('departmentId') departmentId: string,
  ) {
    return await this.departmentsService.deleteDepartment(departmentId);
  }
}
