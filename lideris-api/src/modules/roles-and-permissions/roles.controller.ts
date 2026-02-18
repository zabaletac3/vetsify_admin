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
  ApiOperation,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiParam,
  ApiNotFoundResponse,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import PaginationDto from '@shared/dtos/pagination.dto';
import CreateRoleDto from '@shared/dtos/roles-and-permissions/create-role.dto';
import UpdateRoleDto from '@shared/dtos/roles-and-permissions/update-role.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Role } from '@shared/schemas/role.schema';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { createRoleSchema, idParamSchema, updateRoleSchema } from './joiValidation';
import { RolesService } from './roles.service';

@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  // ROLES
  @Post('create-role')
  @Version('1')
  @ApiOperation({
    summary: 'Create a new role',
    description: 'Creates a new role with specified permissions and module access.',
  })
  @ApiOkResponse({
    type: Role,
    description: 'Role created successfully',
    schema: {
      example: {
        name: 'Admin',
        description: 'Administrator role with full access',
        permissions: ['permission_id_1', 'permission_id_2'],
        isActive: true,
        isDefault: false,
        modulesAllowed: ['users-module', 'roles-module'],
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid role data provided' })
  @UsePipes(new JoiValidationPipe(createRoleSchema))
  createRole(@Body() createRoleDto: CreateRoleDto) {
    return this.rolesService.createRole(createRoleDto);
  }

  @Get('list-roles')
  @Version('1')
  @ApiOperation({
    summary: 'Get all roles',
    description: 'Retrieves a paginated list of all roles in the system',
  })
  @ApiQuery({
    name: 'paginationDto',
    type: PaginationDto,
    required: true,
  })
  @ApiPaginatedResponse(Role)
  getAllRoles(@Query() paginationDto: PaginationDto) {
    return this.rolesService.getAllRoles(paginationDto);
  }

  @Get('find-role/:id')
  @Version('1')
  @ApiOperation({
    summary: 'Find role by ID',
    description: 'Retrieves detailed information about a specific role',
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'Role unique identifier',
  })
  @ApiOkResponse({
    type: Role,
    description: 'Role found successfully',
  })
  @ApiNotFoundResponse({ description: 'Role not found' })
  getRoleById(@Param('id', new JoiValidationPipe(idParamSchema)) id: string) {
    return this.rolesService.getRoleById(id);
  }

  @Patch('update-role/:id')
  @Version('1')
  @ApiOperation({
    summary: 'Update an existing role',
    description:
      'Updates role information including name, description, permissions, and module access',
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'Role unique identifier',
  })
  @ApiOkResponse({
    type: Role,
    description: 'Role updated successfully',
    schema: {
      example: {
        name: 'Updated Admin',
        description: 'Updated administrator role',
        permissions: ['permission_id_1', 'permission_id_2'],
        isActive: true,
        isDefault: false,
        modulesAllowed: ['users-module', 'roles-module'],
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid role data provided' })
  @ApiNotFoundResponse({ description: 'Role not found' })
  updateRole(
    @Param('id', new JoiValidationPipe(idParamSchema)) id: string,
    @Body(new JoiValidationPipe(updateRoleSchema)) updateRoleDto: UpdateRoleDto,
  ) {
    return this.rolesService.updateRole(id, updateRoleDto);
  }

  @Delete('delete-role/:id')
  @Version('1')
  @ApiOperation({
    summary: 'Delete a role',
    description: 'Permanently removes a role from the system. This action cannot be undone.',
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'Role unique identifier to be deleted',
  })
  @ApiOkResponse({
    type: Role,
    description: 'Role successfully deleted',
    schema: {
      example: {
        id: 'role_id',
        name: 'Deleted Role',
        // ... other role properties
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Role not found' })
  @ApiBadRequestResponse({ description: 'Cannot delete role: it may be in use' })
  deleteRole(@Param('id', new JoiValidationPipe(idParamSchema)) id: string) {
    return this.rolesService.deleteRole(id);
  }
}
