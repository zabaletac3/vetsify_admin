import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import PaginationDto from '@shared/dtos/pagination.dto';
import { AddModuleToCompanyDto } from '@shared/dtos/roles-and-permissions/add-module-to-company.dto';
import CreateModulesPermissionDto from '@shared/dtos/roles-and-permissions/create-modules-permission.dto';
import CreatePermissionDto from '@shared/dtos/roles-and-permissions/create-permission.dto';
import CreateRoleDto from '@shared/dtos/roles-and-permissions/create-role.dto';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { ModulePermission } from '@shared/schemas/module-permission.schema';
import { Permission } from '@shared/schemas/permission.schema';
import { Role, RoleDocument } from '@shared/schemas/role.schema';
import { Connection, FilterQuery, Model, Types } from 'mongoose';
import {
  AddOrRemovePermissionRoleDto,
  AddOrRemovePermissionToUserDto,
} from '@shared/dtos/roles-and-permissions/add-or-remove-permission-role.dto';
import { User, UserDocument } from '@shared/schemas/user.schema';
import ListModulesByCompanyDto from '@shared/dtos/roles-and-permissions/list-modules-by-company.dto';
import ListPermissionsDto from '@shared/dtos/roles-and-permissions/list-permissions.dto';
import UpdatePermissionDto from '@shared/dtos/roles-and-permissions/update-permission.sto';
import UpdateRoleDto from '@shared/dtos/roles-and-permissions/update-role.dto';

import { CompaniesService } from '../companies/companies.service';

@Injectable()
export class RolesAndPermissionsService {
  constructor(
    @InjectModel(Role.name) private readonly rolesModel: Model<RoleDocument>,
    @InjectModel(Permission.name) private readonly permissionsModel: Model<Permission>,
    @InjectModel(ModulePermission.name)
    private readonly modulePermissionsModel: Model<ModulePermission>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(User.name) private readonly usersModel: Model<UserDocument>,
    private readonly companyService: CompaniesService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  /**
   * Manages permission assignments for roles
   * @param addOrRemovePermissionDto - Contains roleId, permissionId and operation type (add/remove)
   * @returns Updated role document with modified permissions
   * @throws HttpException if role/permission not found or operation fails
   */
  async addOrRemovePermission(addOrRemovePermissionDto: AddOrRemovePermissionRoleDto) {
    try {
      const role = await this.rolesModel.findById(addOrRemovePermissionDto.roleId);

      if (!role) {
        throw new HttpException('Role not found', HttpStatus.NOT_FOUND);
      }

      const permission = await this.permissionsModel.findById(
        addOrRemovePermissionDto.permissionId,
      );

      if (!permission) {
        throw new HttpException('Permission not found', HttpStatus.NOT_FOUND);
      }

      const typeQuery: Record<AddOrRemoveQuery, any> = {
        [AddOrRemoveQuery.ADD]: { $addToSet: { permissions: permission._id } },
        [AddOrRemoveQuery.REMOVE]: { $pull: { permissions: permission._id } },
        [AddOrRemoveQuery.UPDATE]: { $set: { permissions: permission._id } },
      };

      return await this.rolesModel.findByIdAndUpdate(
        addOrRemovePermissionDto.roleId,
        typeQuery[addOrRemovePermissionDto.typeQuery],
        { new: true },
      );
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Manages permission assignments for roles
   * @param addOrRemovePermissionDto - Contains roleId, permissionId and operation type (add/remove)
   * @returns Updated role document with modified permissions
   * @throws HttpException if role/permission not found or operation fails
   */
  async addOrRemovePermissionToUser(addOrRemovePermissionDto: AddOrRemovePermissionToUserDto) {
    try {
      const user = await this.usersModel
        .findById(addOrRemovePermissionDto.userId)
        .select('-loginHistory');

      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      const permission = await this.permissionsModel.findById(
        addOrRemovePermissionDto.permissionId,
      );

      if (!permission) {
        throw new HttpException('Permission not found', HttpStatus.NOT_FOUND);
      }

      const typeQuery: Record<AddOrRemoveQuery, any> = {
        [AddOrRemoveQuery.ADD]: { $addToSet: { permissions: permission._id } },
        [AddOrRemoveQuery.REMOVE]: { $pull: { permissions: permission._id } },
        [AddOrRemoveQuery.UPDATE]: { $set: { permissions: permission._id } },
      };

      return await this.usersModel.findByIdAndUpdate(
        addOrRemovePermissionDto.userId,
        typeQuery[addOrRemovePermissionDto.typeQuery],
        { new: true },
      );
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Creates a new module permission
   * @param createModulePermissionDto - Module permission data containing module name and associated permissions
   * @returns Newly created module permission document
   * @throws HttpException if creation fails
   */
  async createModulePermission(createModulePermissionDto: CreateModulesPermissionDto) {
    try {
      const collections = await this.connection.db.listCollections().toArray();

      const formattedCollections = collections.map(
        (collection) => collection.name.replace(/_/g, '-') + '-module',
      );

      const modulePermission = await this.modulePermissionsModel.findOne({
        key: createModulePermissionDto.key,
      });

      if (modulePermission) {
        throw new HttpException('Module permission already exists', HttpStatus.BAD_REQUEST);
      }

      if (!formattedCollections.includes(createModulePermissionDto.key)) {
        throw new HttpException(
          `Key must be a valid key name: ${formattedCollections.join(', ')}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      return await this.modulePermissionsModel.create(createModulePermissionDto);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a specific module permission by its ID
   * @param id - The ID of the module permission to find
   * @returns The found module permission or null if not found
   * @throws HttpException if the query fails
   */
  async getModulePermissionById(id: string) {
    try {
      const modulePermission = await this.modulePermissionsModel.findById(id);

      if (!modulePermission) {
        throw new HttpException('Module permission not found', HttpStatus.NOT_FOUND);
      }

      return modulePermission;
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Adds a module to a company
   * @param addModuleToCompanyDto - Contains companyId and moduleId
   * @returns Updated company document with added module
   * @throws HttpException if operation fails
   */
  async addModuleToCompany(addModuleToCompanyDto: AddModuleToCompanyDto) {
    try {
      await Promise.all([
        this.companyService.findCompanyById(addModuleToCompanyDto.companyId),
        this.getModulePermissionById(addModuleToCompanyDto.modulePermissionId),
      ]);

      return await this.companyModel.findByIdAndUpdate(addModuleToCompanyDto.companyId, {
        $addToSet: { modulesPermissions: addModuleToCompanyDto.modulePermissionId },
      });
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a paginated list of module permissions
   * @param paginationDto - Contains skip and limit parameters for pagination
   * @returns Paginated array of module permission documents
   * @throws HttpException if query fails
   */
  async getAllModulePermissions(paginationDto: PaginationDto) {
    try {
      const { skip = 0, limit = 10 } = paginationDto;

      return await this.modulePermissionsModel
        .find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a paginated list of module permissions for a specific company
   * @param listModulesByCompanyDto - Contains companyId and optional module text for filtering
   * @param paginationDto - Contains skip and limit parameters for pagination
   * @returns Paginated array of module permission documents
   * @throws HttpException if query fails
   */
  async listModulesPermissionsByCompanyId(
    listModulesByCompanyDto: ListModulesByCompanyDto,
    paginationDto: PaginationDto,
  ) {
    try {
      const { skip = 0, limit = 10 } = paginationDto;

      const company = await this.companyService.findCompanyById(listModulesByCompanyDto.companyId);

      // const modulesPermissions = company.modulesPermissions;

      // const query: FilterQuery<ModulePermission> = {
      //   _id: { $in: modulesPermissions },
      // };

      // if (listModulesByCompanyDto.module) {
      //   query.key = { $regex: listModulesByCompanyDto.module, $options: 'i' };
      // }

      const modules = await this.modulePermissionsModel.find().skip(skip).limit(limit);

      return modules;
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes all permissions for a specific company
   * @param companyId - The ID of the company to delete permissions for
   * @throws HttpException if the deletion fails
   */
  async deletePermissionsByCompanyId(companyId: string) {
    try {
      await this.permissionsModel.deleteMany({ companyId });
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }
}
