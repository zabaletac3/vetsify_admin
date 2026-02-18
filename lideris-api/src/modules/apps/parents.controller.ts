import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UsePipes } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Parents } from '@shared/schemas/parents.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { CreateParentsDto, UpdateParentsDto } from '../../shared/dtos/apps/parents.dtos';

import { ParentsService } from './parents.service';
import { createParentSchema, updateParentSchema } from './joiValidation';
@ApiTags('apps')
@Controller('apps-parents')
export class ParentsController {
  constructor(private readonly parentsService: ParentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new parent' })
  @ApiResponse({
    status: 201,
    type: Parents,
    description: 'The parent has been successfully created.',
  })
  @ApiBody({ type: CreateParentsDto })
  @UsePipes(new JoiValidationPipe(createParentSchema))
  create(@Body() createParentsDto: CreateParentsDto) {
    return this.parentsService.create(createParentsDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all parents' })
  @ApiPaginatedResponse(Parents)
  @ApiQuery({
    name: 'pagination',
    description: 'Pagination',
    required: false,
    type: PaginationDto,
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.parentsService.findAll(pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a parent by ID' })
  @ApiResponse({
    status: 200,
    type: Parents,
    description: 'Returns the parent with the specified ID.',
  })
  findOne(@Param('id') id: string) {
    return this.parentsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a parent by ID' })
  @ApiResponse({
    status: 200,
    type: Parents,
    description: 'The parent has been successfully updated.',
  })
  @ApiBody({ type: UpdateParentsDto })
  @UsePipes(new JoiValidationPipe(updateParentSchema))
  update(@Param('id') id: string, @Body() updateParentsDto: UpdateParentsDto) {
    return this.parentsService.update(id, updateParentsDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a parent by ID' })
  @ApiResponse({
    status: 200,
    type: Parents,
    description: 'The parent has been successfully deleted.',
  })
  remove(@Param('id') id: string) {
    return this.parentsService.remove(id);
  }
}
