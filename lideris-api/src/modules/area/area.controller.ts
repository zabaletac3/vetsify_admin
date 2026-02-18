import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Version,
  UsePipes,
  Query,
} from '@nestjs/common';
import { CreateAreaDto, UpdateAreaDto } from '@shared/dtos/area/area.dto';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Area } from '@shared/schemas/area.schema';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { SearchDto } from '@shared/dtos/search.dto';

import { AreaService } from './area.service';
import { createAreaSchema, updateAreaSchema } from './joi-validation';

@ApiBearerAuth()
@ApiTags('area')
@Controller('area')
export class AreaController {
  constructor(private readonly areaService: AreaService) {}

  @Version('1')
  @ApiOperation({ summary: 'Create a new area' })
  @ApiResponse({ status: 201, description: 'The area has been successfully created.', type: Area })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(createAreaSchema))
  @Post()
  create(@Body() createAreaDto: CreateAreaDto) {
    return this.areaService.create(createAreaDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get all areas' })
  @ApiNotFoundResponse({ description: 'Company not found' })
  @ApiPaginatedResponse(Area)
  @ApiQuery({
    name: 'departmentId',
    type: String,
    required: false,
    description: 'The department id',
  })
  @Get()
  findAll(
    @Query('companyId') companyId: string,
    @Query() searchDto: SearchDto,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.areaService.findAll(companyId, searchDto, departmentId);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get an area by id' })
  @ApiResponse({ status: 200, description: 'The area has been successfully retrieved.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.areaService.findOne(id);
  }

  @Version('1')
  @ApiOperation({ summary: 'Update an area by id' })
  @ApiResponse({ status: 200, description: 'The area has been successfully updated.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UsePipes(new JoiValidationPipe(updateAreaSchema))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAreaDto: UpdateAreaDto) {
    return this.areaService.update(id, updateAreaDto);
  }

  @Version('1')
  @ApiOperation({ summary: 'Delete an area by id' })
  @ApiResponse({ status: 200, description: 'The area has been successfully deleted.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.areaService.remove(id);
  }
}
