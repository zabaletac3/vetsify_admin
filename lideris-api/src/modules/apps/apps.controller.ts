import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UsePipes,
  Query,
  Version,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Apps } from '@shared/schemas/apps.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { CreateAppstDto, UpdateAppsDto } from '../../shared/dtos/apps/app.dtos';

import { AppsService } from './apps.service';
import { createAppSchema, updateAppSchema } from './joiValidation';

@ApiBearerAuth()
@ApiTags('apps')
@Controller('apps')
export class AppsController {
  constructor(private readonly appsService: AppsService) {}

  @Version('1')
  @Post()
  @ApiOperation({ summary: 'Create a new app' })
  @ApiResponse({
    status: 201,
    type: Apps,
    description: 'The app has been successfully created.',
  })
  @ApiBody({ type: CreateAppstDto })
  @UsePipes(new JoiValidationPipe(createAppSchema))
  create(@Body() createAppsParentDto: CreateAppstDto) {
    return this.appsService.create(createAppsParentDto);
  }

  @Version('1')
  @Get()
  @ApiOperation({ summary: 'Get all apps' })
  @ApiQuery({
    name: 'pagination',
    description: 'Pagination',
    required: false,
    type: PaginationDto,
  })
  @ApiPaginatedResponse(Apps)
  findAll(@Query() pagination: PaginationDto) {
    return this.appsService.findAll(pagination);
  }

  @Version('1')
  @Get(':id')
  @ApiOperation({ summary: 'Get an app by ID' })
  @ApiResponse({
    status: 200,
    type: Apps,
    description: 'Returns the app with the specified ID.',
  })
  findOne(@Param('id') id: string) {
    return this.appsService.findOne(id);
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({ summary: 'Update an app by ID' })
  @ApiResponse({
    status: 200,
    type: Apps,
    description: 'The app has been successfully updated.',
  })
  @UsePipes(new JoiValidationPipe(updateAppSchema))
  update(@Param('id') id: string, @Body() updateAppsDto: UpdateAppsDto) {
    return this.appsService.update(id, updateAppsDto);
  }

  @Version('1')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an app by ID' })
  @ApiResponse({
    status: 200,
    type: Apps,
    description: 'The app has been successfully deleted.',
  })
  remove(@Param('id') id: string) {
    return this.appsService.remove(id);
  }
}
