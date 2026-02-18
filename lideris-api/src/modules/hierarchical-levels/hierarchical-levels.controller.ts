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
import { ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SearchDto } from '@shared/dtos/search.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { HierarchicalLevel } from '@shared/schemas/hierarchical-level.schema';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import {
  CreateHierarchicalLevelDto,
  HandleArrayFieldDto,
  HierarchicalLevelPaginationDto,
  UpdateHierarchicalLevelDto,
} from '@shared/dtos/hierarchical-levels/hierarchical-levels.dto';

import { HierarchicalLevelsService } from './hierarchical-levels.service';
import {
  createHierarchicalLevelSchema,
  handleArrayFieldSchema,
  updateHierarchicalLevelSchema,
} from './joi-validation';

@ApiTags('human-resources')
@Controller('hierarchical-levels')
export class HierarchicalLevelsController {
  constructor(private readonly hierarchicalLevelsService: HierarchicalLevelsService) {}

  @Version('1')
  @ApiOperation({
    summary: 'Get all hierarchical levels',
    description:
      'Retrieves a paginated list of hierarchical levels with filtering capabilities:\n' +
      '- Supports search by: name, description, competencies, responsibilities\n' +
      '- Filters by company\n' +
      '- Returns levels ordered by order field\n' +
      '- Excludes soft-deleted records',
  })
  @ApiResponse({
    status: 200,
    description:
      '✅ Successfully retrieved hierarchical levels list with pagination metadata:\n' +
      '- items: Array of hierarchical level objects\n' +
      '- total: Total number of levels matching filters\n' +
      '- totalPages: Total number of pages',
  })
  @ApiResponse({
    status: 400,
    description: '❌ Bad Request – Invalid query parameters or filter values',
  })
  @ApiPaginatedResponse(HierarchicalLevel)
  @Get(':companyId')
  async findAll(@Param('companyId') companyId: string, @Query() searchDto: SearchDto) {
    return this.hierarchicalLevelsService.findAll(companyId, searchDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Get hierarchical level by ID',
    description:
      'Retrieves detailed information of a specific hierarchical level:\n' +
      '- Returns level with all details\n' +
      '- Validates level exists\n' +
      '- Includes competencies, responsibilities, and associated positions/users',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Hierarchical level found successfully with:\n' +
      '- Full level details\n' +
      '- List of competencies\n' +
      '- List of responsibilities\n' +
      '- Associated positions and users',
    type: HierarchicalLevel,
  })
  @ApiResponse({
    status: 400,
    description: '❌ Bad Request – Invalid ObjectId format',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Hierarchical level with given ID not found',
  })
  @Get(':companyId/:id')
  async findOne(
    @Param('companyId') companyId: string,
    @Param('id') id: string,
    @Query() hierarchicalLevelPaginationDto: HierarchicalLevelPaginationDto,
  ) {
    return this.hierarchicalLevelsService.findOne(companyId, id, hierarchicalLevelPaginationDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Create hierarchical level',
    description:
      'Creates a new hierarchical level with the following process:\n' +
      '- Validates name and order uniqueness\n' +
      '- Validates all required fields\n' +
      '- Sets default isActive to true\n' +
      '- Associates with company\n' +
      '- Creates competencies and responsibilities lists',
  })
  @ApiOkResponse({
    status: 201,
    description:
      '✅ Hierarchical level created successfully:\n' +
      '- Returns created level object\n' +
      '- All validations passed',
    type: HierarchicalLevel,
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '- Invalid data format or missing required fields\n' +
      '- Level name already exists\n' +
      '- Order number already exists\n' +
      '- Invalid level type',
  })
  @UsePipes(new JoiValidationPipe(createHierarchicalLevelSchema))
  @Post(':companyId')
  async create(
    @Param('companyId') companyId: string,
    @Body() createDto: CreateHierarchicalLevelDto,
  ) {
    return await this.hierarchicalLevelsService.create(companyId, createDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Update hierarchical level',
    description:
      'Updates hierarchical level information:\n\n' +
      '**Allowed field updates:**\n' +
      '- name: Level name\n' +
      '- description: Level description\n' +
      '- type: Level type (OPERATIONAL, TACTICAL, STRATEGIC)\n' +
      '- order: Display order\n' +
      '- isActive: Active status\n\n' +
      '**Important notes:**\n' +
      '- Only specified fields in the DTO are updated\n' +
      '- Validates level exists before updating\n' +
      '- Returns updated level object',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Hierarchical level updated successfully:\n' +
      '- Returns updated level object\n' +
      '- All validations passed',
    type: HierarchicalLevel,
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '- Invalid ObjectId format\n' +
      '- Invalid field values\n' +
      '- Name or order already exists (if changed)',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Hierarchical level not found',
  })
  @UsePipes(new JoiValidationPipe(updateHierarchicalLevelSchema))
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateDto: UpdateHierarchicalLevelDto) {
    return await this.hierarchicalLevelsService.updateBase(id, updateDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Handle competencies and responsibilities operations',
    description:
      'Manages addition, removal, and update of competencies and responsibilities:\n\n' +
      '**Actions:**\n' +
      '- `add`: Add new items to the array\n' +
      '  - Required fields: action, field, items\n' +
      '  - items: array of strings (min 1 item)\n\n' +
      '- `remove`: Remove an item from the array\n' +
      '  - Required fields: action, field, itemToRemove\n' +
      '  - itemToRemove: string to remove\n\n' +
      '- `update`: Update an existing item\n' +
      '  - Required fields: action, field, oldItem, newItem\n' +
      '  - oldItem: current value\n' +
      '  - newItem: new value\n\n' +
      '**Fields:**\n' +
      '- `competencies`: Manages competencies array\n' +
      '- `responsibilities`: Manages responsibilities array\n\n' +
      '**Validations:**\n' +
      '- Items must be 3-200 characters\n' +
      '- Prevents duplicate items (case-insensitive)\n' +
      '- Verifies item exists before remove/update\n' +
      '- All strings are trimmed automatically',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Operation completed successfully:\n' +
      '- Returns updated hierarchical level\n' +
      '- Changes are immediately saved',
    type: HierarchicalLevel,
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '**For add action:**\n' +
      '- Items array is empty or not provided\n' +
      '- All items already exist in the array\n' +
      '- Items contain empty strings\n\n' +
      '**For remove action:**\n' +
      '- itemToRemove not provided\n' +
      '- Item not found in array\n' +
      '- Array is empty\n\n' +
      '**For update action:**\n' +
      '- oldItem or newItem not provided\n' +
      '- oldItem not found in array\n' +
      '- newItem already exists in array\n' +
      '- Array is empty\n\n' +
      '**General:**\n' +
      '- Invalid action or field value\n' +
      '- Invalid ObjectId format',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Hierarchical level not found',
  })
  @UsePipes(new JoiValidationPipe(handleArrayFieldSchema))
  @Patch('handle-array-field/:id')
  async handleArrayField(
    @Param('id') id: string,
    @Body() handleArrayFieldDto: HandleArrayFieldDto,
  ) {
    return await this.hierarchicalLevelsService.handleArrayField(id, handleArrayFieldDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Delete hierarchical level',
    description:
      'Deletes a hierarchical level with safety checks:\n\n' +
      '**Validation process:**\n' +
      '- Verifies level exists\n' +
      '- Checks if level has associated positions\n' +
      '- Checks if level has associated users\n' +
      '- Only deletes if no dependencies exist\n\n' +
      '**Important:**\n' +
      '- This is a hard delete, not a soft delete\n' +
      '- Cannot be undone\n' +
      '- Prevents orphaned positions or users',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Hierarchical level deleted successfully:\n' +
      '- Level permanently removed from database\n' +
      '- Returns success confirmation',
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n' +
      '- Invalid ObjectId format\n' +
      '- Level has associated positions\n' +
      '- Level has associated users\n' +
      '- Cannot delete level with dependencies',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Hierarchical level not found',
  })
  @Delete(':id')
  async delete(@Param('id') id: string) {
    return await this.hierarchicalLevelsService.delete(id);
  }
}
