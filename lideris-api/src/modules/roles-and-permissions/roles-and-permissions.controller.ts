import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Version,
  UsePipes,
  Query,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiTags,
  ApiOperation,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import CreateModulesPermissionDto from '@shared/dtos/roles-and-permissions/create-modules-permission.dto';
import { Role } from '@shared/schemas/role.schema';
import { ModulePermission } from '@shared/schemas/module-permission.schema';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationDto from '@shared/dtos/pagination.dto';
import { AddModuleToCompanyDto } from '@shared/dtos/roles-and-permissions/add-module-to-company.dto';
import { Company } from '@shared/schemas/company.schema';
import {
  AddOrRemovePermissionRoleDto,
  AddOrRemovePermissionToUserDto,
} from '@shared/dtos/roles-and-permissions/add-or-remove-permission-role.dto';
import { User } from '@shared/schemas/user.schema';
import ListModulesByCompanyDto from '@shared/dtos/roles-and-permissions/list-modules-by-company.dto';

import { RolesAndPermissionsService } from './roles-and-permissions.service';
import {
  createPermissionSchema,
  createModulePermissionSchema,
  addOrRemovePermissionSchema,
  idParamSchema,
  addOrRemovePermissionToUserSchema,
  listModulesByCompanyDtoSchema,
} from './joiValidation';
import { PermissionsService } from './permissions.service';

@ApiTags('roles-and-permissions')
@Controller('roles-and-permissions')
export class RolesAndPermissionsController {
  constructor(
    private readonly rolesAndPermissionsService: RolesAndPermissionsService,
    private readonly permissionsService: PermissionsService,
  ) {}

  // MODULE PERMISSIONS
  @Post('create-module-permission')
  @Version('1')
  @ApiOperation({
    summary: 'Create a module permission',
    description: 'Creates a new module permission entry to manage module-level access',
  })
  @ApiOkResponse({
    type: ModulePermission,
    description: 'Module permission created successfully',
    schema: {
      example: {
        key: 'users-module',
        deletedAt: null,
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid module permission data or duplicate key',
  })
  @UsePipes(new JoiValidationPipe(createModulePermissionSchema))
  createModulePermission(@Body() createModulePermissionDto: CreateModulesPermissionDto) {
    return this.rolesAndPermissionsService.createModulePermission(createModulePermissionDto);
  }

  @Get('get-apps-by-company/:companyId')
  @Version('1')
  @ApiOperation({
    summary: 'Get apps by company',
    description: 'Get apps by company',
  })
  getAppsByCompany(@Param('companyId') companyId: string, @Query() pagination: PaginationDto) {
    return this.permissionsService.getAppsByCompany(companyId, pagination);
  }

  @Get('list-module-permissions')
  @Version('1')
  @ApiOperation({
    summary: 'List all module permissions',
    description: 'Retrieves a paginated list of all module-level permissions',
  })
  @ApiOkResponse({
    type: [ModulePermission],
    description: 'List of module permissions retrieved successfully',
    schema: {
      example: [
        {
          key: 'users-module',
          deletedAt: null,
        },
      ],
    },
  })
  getAllModulePermissions(@Query() paginationDto: PaginationDto) {
    return this.rolesAndPermissionsService.getAllModulePermissions(paginationDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'List modules permissions by company ID',
    description: 'Retrieves a list of modules permissions for a specific company',
  })
  @ApiOkResponse({
    type: [ModulePermission],
    description: 'List of modules permissions retrieved successfully',
  })
  @Get('list-modules-permissions-by-company')
  @UsePipes(new JoiValidationPipe(listModulesByCompanyDtoSchema))
  listModulesPermissionsByCompanyId(
    @Query() listModulesByCompanyDto: ListModulesByCompanyDto,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.rolesAndPermissionsService.listModulesPermissionsByCompanyId(
      listModulesByCompanyDto,
      paginationDto,
    );
  }

  @Patch('add-module-to-company')
  @Version('1')
  @ApiOperation({
    summary: 'Add a module to a company',
    description: 'Add a module to a company',
  })
  @ApiOkResponse({
    type: Company,
    description: 'Company updated successfully',
  })
  @ApiNotFoundResponse({ description: 'Company not found' })
  @ApiBadRequestResponse({ description: 'Invalid company data provided' })
  async addModuleToCompany(@Body() addModuleToCompanyDto: AddModuleToCompanyDto) {
    return this.rolesAndPermissionsService.addModuleToCompany(addModuleToCompanyDto);
  }

  // ROLE-PERMISSION RELATIONSHIP
  @Patch('manage-role-permission')
  @Version('1')
  @ApiOperation({
    summary: 'Manage role permissions',
    description:
      'Add or remove permissions from a role. This endpoint handles the relationship between roles and permissions.',
  })
  @ApiOkResponse({
    type: Role,
    description: 'Permission successfully added/removed from role',
    schema: {
      example: {
        roleId: 'role_id',
        permissionId: 'permission_id',
        typeQuery: 'ADD',
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid role or permission data' })
  @ApiNotFoundResponse({ description: 'Role or permission not found' })
  @UsePipes(new JoiValidationPipe(addOrRemovePermissionSchema))
  addOrRemovePermission(@Body() addOrRemovePermissionDto: AddOrRemovePermissionRoleDto) {
    return this.rolesAndPermissionsService.addOrRemovePermission(addOrRemovePermissionDto);
  }

  // ROLE-PERMISSION RELATIONSHIP
  @Patch('manage-user-permission')
  @Version('1')
  @ApiOperation({
    summary: 'Manage user permissions',
    description:
      'Add or remove permissions from a user. This endpoint handles the relationship between users and permissions.',
  })
  @ApiOkResponse({
    type: User,
    description: 'Permission successfully added/removed from user',
    schema: {
      example: {
        userId: 'user_id',
        permissionId: 'permission_id',
        typeQuery: 'ADD',
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid user or permission data' })
  @ApiNotFoundResponse({ description: 'User or permission not found' })
  @UsePipes(new JoiValidationPipe(addOrRemovePermissionToUserSchema))
  addOrRemovePermissionToUser(@Body() addOrRemovePermissionDto: AddOrRemovePermissionToUserDto) {
    return this.rolesAndPermissionsService.addOrRemovePermissionToUser(addOrRemovePermissionDto);
  }
}
