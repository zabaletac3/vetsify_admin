import {
  Controller,
  UsePipes,
  Post,
  Version,
  Body,
  Param,
  Get,
  Query,
  Delete,
  Patch,
} from '@nestjs/common';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import CreatePositionDto from '@shared/dtos/companies/create-position.dto';
import { Position } from '@shared/schemas/position.schema';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { PositionFilterDto } from '@shared/dtos/position-filter.dto';
import { SearchDto } from '@shared/dtos/search.dto';
import UpdatePositionDto from '@shared/dtos/companies/update-position.dto';

import { PositionsService } from '../companies/positions.service';
import { CreatePositionSchema, UpdatePositionSchema } from '../companies/joiValidation';

@ApiTags('human-resources')
@Controller('positions')
export class PositionsController {
  constructor(private readonly positionsService: PositionsService) {}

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
  async getPositions(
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
}
