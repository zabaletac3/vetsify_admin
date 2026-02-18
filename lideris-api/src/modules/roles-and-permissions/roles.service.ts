import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import PaginationDto from '@shared/dtos/pagination.dto';
import CreateRoleDto from '@shared/dtos/roles-and-permissions/create-role.dto';
import UpdateRoleDto from '@shared/dtos/roles-and-permissions/update-role.dto';
import { Role, RoleDocument } from '@shared/schemas/role.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Model } from 'mongoose';

@Injectable()
export class RolesService {
  constructor(@InjectModel(Role.name) private readonly rolesModel: Model<RoleDocument>) {}

  /**
   * Creates a new role
   * @param role - Role data containing name and description
   * @returns Newly created role document
   * @throws HttpException if creation fails
   */
  async createRole(role: CreateRoleDto) {
    try {
      const newRole = new this.rolesModel(role);

      return await newRole.save();
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a paginated list of roles
   * @param paginationDto - Contains skip and limit parameters for pagination
   * @returns Paginated array of role documents
   * @throws HttpException if query fails
   */
  async getAllRoles(paginationDto: PaginationDto) {
    try {
      const { skip = 0, limit = 10 } = paginationDto;

      const [roles, total] = await Promise.all([
        this.rolesModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
        this.rolesModel.countDocuments(),
      ]);

      return paginateDataUtil(roles, total, paginationDto);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a role by its unique identifier
   * @param id - Role identifier
   * @returns Role document if found, null otherwise
   * @throws HttpException if query fails
   */
  async getRoleById(id: string) {
    try {
      return await this.rolesModel.findById(id);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates an existing role's information
   * @param id - Role identifier
   * @param role - Updated role data
   * @returns Updated role document
   * @throws HttpException if update fails
   */
  async updateRole(id: string, role: UpdateRoleDto) {
    try {
      return await this.rolesModel.findByIdAndUpdate(id, role);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes a role from the system
   * @param id - The ID of the role to delete
   * @returns The deleted role
   * @throws HttpException if the deletion fails
   */
  async deleteRole(id: string) {
    try {
      return await this.rolesModel.findByIdAndDelete(id);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }
}
