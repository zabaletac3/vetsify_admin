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
  ApiBadRequestResponse,
  ApiBody,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Permission } from '@shared/schemas/permission.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import CreatePermissionDto from '@shared/dtos/roles-and-permissions/create-permission.dto';
import ListPermissionsDto from '@shared/dtos/roles-and-permissions/list-permissions.dto';
import {
  AddOrRemovePermissionsToPositionDto,
  AddOrRemovePermissionsToUserDto,
} from '@shared/dtos/roles-and-permissions/permissions.dto';
import { ParentGroupDto } from '@shared/dtos/roles-and-permissions/permission-app-group.dto';
import {
  AppsWithExceptionsByUserDto,
  ListUserWithPermissionsDto,
} from '@shared/dtos/roles-and-permissions/permission-user-group.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { AppsByCompanyResponseDto } from '@shared/dtos/permissions/permissions.dto';
import { Position } from '@shared/schemas/position.schema';
import { SearchDto } from '@shared/dtos/search.dto';

import { PermissionsService } from './permissions.service';
import {
  createPermissionSchema,
  idParamSchema,
  addOrRemovePermissionsToPositionSchema,
  addOrRemovePermissionsToUserSchema,
} from './joiValidation';

@ApiTags('permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  // PERMISSIONS
  @Post()
  @Version('1')
  @ApiOperation({
    summary: 'Create a new permission',
    description: 'Creates a new permission for a specific resource and action',
  })
  @ApiOkResponse({
    type: Permission,
    description: 'Permission created successfully',
    schema: {
      example: {
        resource: 'users',
        action: 'CREATE',
        description: 'Permission to create users',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid permission data or duplicate permission',
  })
  @UsePipes(new JoiValidationPipe(createPermissionSchema))
  createPermission(@Body() createPermissionDto: CreatePermissionDto) {
    return this.permissionsService.createPermission(createPermissionDto);
  }

  @Get()
  @Version('1')
  @ApiOperation({
    summary: 'List all permissions',
    description: 'Retrieves a paginated list of all permissions in the system',
  })
  @ApiQuery({
    name: 'companyId',
    type: String,
    required: true,
    description: 'The company id',
  })
  @ApiPaginatedResponse(Permission)
  getAllPermissions(
    @Query() listPermissionsDto: ListPermissionsDto,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.permissionsService.getAllPermissions(listPermissionsDto, paginationDto);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Find permission by ID',
    description: 'Retrieves detailed information about a specific permission',
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'Permission unique identifier',
  })
  @ApiOkResponse({
    type: Permission,
    description: 'Permission found successfully',
  })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  getPermissionById(@Param('id', new JoiValidationPipe(idParamSchema)) id: string) {
    return this.permissionsService.getPermissionById(id);
  }

  @Get('company/:companyId/group-by-app')
  @Version('1')
  @ApiOperation({
    summary: 'Get permissions by company and group by app',
    description: 'Retrieves permissions grouped by app',
  })
  @ApiBadRequestResponse({
    description: 'Invalid company ID provided',
  })
  @ApiNotFoundResponse({
    description: 'Permissions not found',
  })
  @ApiPaginatedResponse(AppsByCompanyResponseDto)
  getPermisionsGroupByApp(
    @Param('companyId', new JoiValidationPipe(idParamSchema)) idCompany: string,
    @Query() paginationDto: PaginationDto,
    @Query('search') search?: string,
  ) {
    return this.permissionsService.getAppsByCompany(idCompany, paginationDto, search);
  }

  @Get('company/:companyId/app/:appId')
  @Version('1')
  @ApiOperation({
    summary: 'Get positions by app',
    description: 'Retrieves positions by app',
  })
  @ApiPaginatedResponse(Position)
  async getPositionsByApp(
    @Param('companyId') companyId: string,
    @Param('appId') appId: string,
    @Query() searchWithPaginationDto: SearchDto,
  ) {
    return this.permissionsService.getPositionsByApp(companyId, appId, searchWithPaginationDto);
  }

  @Get('company/:companyId/app/:appId/position/:positionId')
  @Version('1')
  @ApiOperation({
    summary: 'Get permissions by company, app, and position',
    description: 'Retrieves permissions by company, app, and position',
  })
  @ApiPaginatedResponse(ParentGroupDto)
  async getPermissionsByCompanyAppPosition(
    @Param('companyId') companyId: string,
    @Param('appId') appId: string,
    @Param('positionId') positionId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.permissionsService.getPermissionsByCompanyAppPosition(
      companyId,
      appId,
      positionId,
      paginationDto,
    );
  }

  @Get('apps-by-position/:positionId')
  @Version('1')
  @ApiOperation({
    summary: 'Get apps by position ID',
    description: 'Retrieves apps by position ID',
  })
  @ApiParam({
    name: 'positionId',
    required: true,
    description: 'Position unique identifier',
  })
  getAppsByPositionID(
    @Param('positionId') positionId: string,
    @Query() searchAndPaginationDto: SearchDto,
  ) {
    return this.permissionsService.getAppsByPositionID(positionId, searchAndPaginationDto);
  }

  @Get('company/:companyId/users-with-exceptions')
  @Version('1')
  @ApiOperation({
    summary: 'Get users with exceptions by company ID',
    description: 'Retrieves users with exceptions by company ID',
  })
  @ApiParam({
    name: 'companyId',
    required: true,
    description: 'Company unique identifier',
  })
  @ApiPaginatedResponse(ListUserWithPermissionsDto)
  @ApiBadRequestResponse({
    description: 'Invalid company ID provided',
  })
  getUserWithExceptionsByCompanyId(
    @Param('companyId', new JoiValidationPipe(idParamSchema)) companyId: string,
    @Query() paginationDto: SearchDto,
  ) {
    return this.permissionsService.getUserWithExceptionsByCompanyId(companyId, paginationDto);
  }

  @Get('company/:companyId/apps-with-access-by-user/:userId')
  @Version('1')
  @ApiOperation({
    summary: 'Get apps with access by user',
    description: 'Retrieves apps with access by user',
  })
  @ApiParam({
    name: 'companyId',
    required: true,
    description: 'Company unique identifier',
  })
  @ApiParam({
    name: 'userId',
    required: true,
    description: 'User unique identifier',
  })
  @ApiPaginatedResponse(AppsWithExceptionsByUserDto)
  @ApiBadRequestResponse({
    description: 'Invalid company ID provided',
  })
  getAppsWithAccessByUser(
    @Param('companyId', new JoiValidationPipe(idParamSchema)) companyId: string,
    @Param('userId', new JoiValidationPipe(idParamSchema)) userId: string,
    @Query('positionId', new JoiValidationPipe(idParamSchema)) positionId: string,
    @Query() paginationDto: SearchDto,
  ) {
    return this.permissionsService.getAppsWithAccessByUser(
      companyId,
      userId,
      positionId,
      paginationDto,
    );
  }

  @Get('company/:companyId/permissions-by-user/:userId/app/:appId')
  @Version('1')
  @ApiOperation({
    summary: 'Get permissions by user and app',
    description: 'Retrieves permissions by user and app',
  })
  @ApiParam({
    name: 'companyId',
    required: true,
    description: 'Company unique identifier',
  })
  @ApiParam({
    name: 'userId',
    required: true,
    description: 'User unique identifier',
  })
  @ApiParam({
    name: 'appId',
    required: true,
    description: 'App unique identifier',
  })
  @ApiPaginatedResponse(ParentGroupDto)
  @ApiBadRequestResponse({
    description: 'Invalid company ID provided',
  })
  getAppsWithAccessByUserAndApp(
    @Param('companyId', new JoiValidationPipe(idParamSchema)) companyId: string,
    @Param('userId', new JoiValidationPipe(idParamSchema)) userId: string,
    @Param('appId', new JoiValidationPipe(idParamSchema)) appId: string,
    @Query('positionId', new JoiValidationPipe(idParamSchema)) positionId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.permissionsService.getAppsWithAccessByUserAndApp(
      userId,
      companyId,
      appId,
      positionId,
      paginationDto,
    );
  }

  @Version('1')
  @ApiOperation({
    summary: 'Add or remove permissions from a position',
    description: 'Adds or removes permissions from a specific position',
  })
  @ApiBody({ type: AddOrRemovePermissionsToPositionDto })
  @UsePipes(new JoiValidationPipe(addOrRemovePermissionsToPositionSchema))
  @Patch('add-or-remove-permissions-to-position')
  async addOrRemovePermissionsToPosition(
    @Body()
    addOrRemovePermissionsToPositionDto: AddOrRemovePermissionsToPositionDto,
  ) {
    return await this.permissionsService.addOrRemovePermissionsToPosition(
      addOrRemovePermissionsToPositionDto,
    );
  }

  @Version('1')
  @ApiOperation({
    summary: 'Add or remove permissions from a user',
    description: 'Adds or removes permissions from a specific user',
  })
  @ApiBody({ type: AddOrRemovePermissionsToUserDto })
  @UsePipes(new JoiValidationPipe(addOrRemovePermissionsToUserSchema))
  @Patch('add-or-remove-permissions-to-user')
  addOrRemovePermissionsToUser(
    @Body()
    addOrRemovePermissionsToUserDto: AddOrRemovePermissionsToUserDto,
  ) {
    return this.permissionsService.addOrRemovePermissionsToUser(addOrRemovePermissionsToUserDto);
  }

  @Patch(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Update a permission',
    description: "Updates an existing permission's resource, action, or description",
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'Permission unique identifier',
  })
  @ApiOkResponse({
    type: Permission,
    description: 'Permission updated successfully',
    schema: {
      example: {
        resource: 'users',
        action: 'UPDATE',
        description: 'Updated permission description',
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid permission data provided' })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  updatePermission(
    @Param('id', new JoiValidationPipe(idParamSchema)) id: string,
    @Body(new JoiValidationPipe(createPermissionSchema)) updatePermissionDto: CreatePermissionDto,
  ) {
    return this.permissionsService.updatePermission(id, updatePermissionDto);
  }

  @Delete(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Delete a permission',
    description:
      'Permanently removes a permission. Warning: This will also remove the permission from any roles that have it.',
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'Permission unique identifier to be deleted',
  })
  @ApiOkResponse({
    type: Permission,
    description: 'Permission successfully deleted',
  })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  @ApiBadRequestResponse({ description: 'Cannot delete permission: it may be in use' })
  deletePermission(@Param('id', new JoiValidationPipe(idParamSchema)) id: string) {
    return this.permissionsService.deletePermission(id);
  }
}
