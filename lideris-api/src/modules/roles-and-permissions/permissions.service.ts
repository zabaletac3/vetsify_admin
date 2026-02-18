import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FilterQuery, Model, Types } from 'mongoose';
import { Permission, PermissionDocument } from '@shared/schemas/permission.schema';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import CreatePermissionDto from '@shared/dtos/roles-and-permissions/create-permission.dto';
import ListPermissionsDto from '@shared/dtos/roles-and-permissions/list-permissions.dto';
import UpdatePermissionDto from '@shared/dtos/roles-and-permissions/update-permission.sto';
import { InjectModel } from '@nestjs/mongoose';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import {
  AddOrRemovePermissionsToPositionDto,
  AddOrRemovePermissionsToUserDto,
} from '@shared/dtos/roles-and-permissions/permissions.dto';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { Apps, AppsDocument } from '@shared/schemas/apps.schema';
import {
  IApp,
  IParent,
  IPermission,
  IParentGroup,
} from '@shared/interfaces/interface-schemas/permissions-populate.interface';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import {
  PermissionResponseDto,
  AppsByCompanyResponseDto,
  ModulesWithPermissionsMaps,
} from '@shared/dtos/permissions/permissions.dto';
import { PositionResponseDto } from '@shared/dtos/companies/position.response';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { SearchDto } from '@shared/dtos/search.dto';
import { IUserPermissionsPopulated } from '@shared/interfaces/interface-schemas/user-permissions-populated.interface';
import { AppsWithExceptionsByUserDto } from '@shared/dtos/roles-and-permissions/permission-user-group.dto';
import { CacheInvalidationService } from '@shared/services/cache-invalidation.service';

import { ParentsService } from '../apps/parents.service';
import { PositionsService } from '../companies/positions.service';
import { UsersService } from '../users/users.service';
import { CompaniesService } from '../companies/companies.service';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectModel(Permission.name) private readonly permissionsModel: Model<PermissionDocument>,
    @InjectModel(Position.name) private readonly positionModel: Model<PositionDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Apps.name) private readonly appsModel: Model<AppsDocument>,
    @InjectModel(Parents.name) private readonly parentsModel: Model<ParentsDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    private readonly parentService: ParentsService,
    private readonly positionService: PositionsService,
    private readonly userService: UsersService,
    private readonly companyService: CompaniesService,
    private readonly cacheInvalidationService: CacheInvalidationService,
  ) {}

  /**
   * Creates a new permission
   * @param permission - Permission data containing name and description
   * @returns Newly created permission document
   * @throws HttpException if creation fails
   */
  async createPermission(permission: CreatePermissionDto) {
    try {
      await this.parentService.findOne(permission.parentId.toString());

      const existingPermission = await this.permissionsModel.findOne({
        action: permission.action,
        parentId: permission.parentId,
      });

      if (existingPermission) {
        throw new HttpException('Permission already exists', HttpStatus.BAD_REQUEST);
      }

      return await this.permissionsModel.create(permission);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  async getAppsByCompany(
    companyId: string,
    pagination: PaginationDto,
    search?: string,
  ): Promise<PaginationResponseDto<AppsByCompanyResponseDto>> {
    try {
      const [company, allPositions] = await Promise.all([
        this.companyService.findCompanyById(companyId),
        this.positionModel
          .find({ companyId: companyId })
          .populate({
            path: 'permissions',
            model: Permission.name,
            select: 'parentId',
            populate: {
              path: 'parentId',
              model: Parents.name,
              select: 'app',
              populate: {
                path: 'app',
                model: Apps.name,
                select: '_id',
              },
            },
          })
          .populate({
            path: 'apps',
            model: Apps.name,
            select: '_id',
          })
          .select('permissions name description apps')
          .lean<PositionResponseDto[]>(),
      ]);

      let companyApps = company?.apps as unknown as AppsDocument[];

      if (!companyApps || companyApps?.length === 0) {
        return paginateDataUtil([], 0, pagination);
      }

      if (search?.trim()) {
        const regex = new RegExp(search.trim(), 'i');

        companyApps = companyApps.filter((app) => regex.test(app.name));
        if (!companyApps.length) return paginateDataUtil([], 0, pagination);
      }

      // Map to group positions by app
      const appGroups = new Map();

      // Initialize apps of the company in the Map
      companyApps.forEach((app: AppsDocument) => {
        appGroups.set(app._id.toString(), {
          app,
          positions: new Set(), // Set to avoid duplicates of positions
          positionsWithPermissions: new Set(),
        });
      });

      // Process each position once
      allPositions.forEach((position: PositionResponseDto) => {
        // Check direct apps of the position
        position.apps?.forEach((app) => {
          const appId = app._id.toString();

          if (appGroups.has(appId)) {
            appGroups.get(appId).positions.add(position._id.toString());
          }
        });

        // Check apps from permissions
        (position.permissions as PermissionResponseDto[])?.forEach(
          (permission: PermissionResponseDto) => {
            const app = permission?.parentId?.app;

            if (app) {
              const appId = app._id.toString();

              if (appGroups.has(appId)) {
                const group = appGroups.get(appId);

                group.positions.add(position._id.toString());
                group.positionsWithPermissions.add(position._id.toString());
              }
            }
          },
        );

        delete position.apps;
        delete position.permissions;
      });

      // Convert to final format with counts
      const result = Array.from(appGroups.values()).map((group) => ({
        _id: group.app._id,
        name: group.app.name,
        description: group.app.description,
        positionsCount: group.positions.size,
        positionsWithPermissionsCount: group.positionsWithPermissions.size,
        positions: allPositions.filter((pos) => group.positions.has(pos._id.toString())),
        positionsWithPermissions: allPositions.filter((pos) =>
          group.positionsWithPermissions.has(pos._id.toString()),
        ),
      }));

      return paginateDataUtil(result, result.length, pagination);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  async getPositionsByApp(
    companyId: string,
    appId: string,
    searchWithPaginationDto: SearchDto,
  ): Promise<{
    app: string;
    appDescription: string;
    positions: PaginationResponseDto<Position>;
  }> {
    try {
      const { skip = 0, limit = 10, search } = searchWithPaginationDto;

      const filter: FilterQuery<Position> = {
        companyId: new Types.ObjectId(companyId),
        apps: { $in: [new Types.ObjectId(appId)] },
      };

      if (search?.trim()) {
        const regex = new RegExp(search.trim(), 'i');

        filter['$or'] = [{ name: regex }, { description: regex }];
      }

      const [company, app, allPositions, total] = await Promise.all([
        this.companyService.findCompanyById(companyId),
        this.appsModel.findById(appId),
        this.positionModel
          .find(filter)
          .select('name description apps permissions')
          .skip(skip)
          .limit(limit)
          .populate({
            path: 'permissions',
            model: Permission.name,
            select: 'name description',
          })
          .populate({
            path: 'apps',
            model: Apps.name,
            select: 'name description',
          })
          .lean<Position[]>(),
        this.positionModel.countDocuments(filter),
      ]);

      if (!app) {
        throw new HttpException('App not found', HttpStatus.NOT_FOUND);
      }

      return {
        app: app?.name ?? null,
        appDescription: app?.description ?? null,
        positions: paginateDataUtil(allPositions, total, searchWithPaginationDto),
      };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a paginated list of permissions
   * @param paginationDto - Contains skip and limit parameters for pagination
   * @returns Paginated array of permission documents
   * @throws HttpException if query fails
   */
  async getAllPermissions(listPermissionsDto: ListPermissionsDto, paginationDto: PaginationDto) {
    try {
      if (!listPermissionsDto.companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = paginationDto;

      const query: FilterQuery<Permission> = {};

      query.companyId = new Types.ObjectId(listPermissionsDto.companyId);

      if (listPermissionsDto.action) {
        query.action = { $regex: listPermissionsDto.action, $options: 'i' };
      }

      const [permissions, total] = await Promise.all([
        this.permissionsModel
          .find(query)
          .populate({
            path: 'parentId',
            model: Parents.name,
          })
          .sort({ action: -1 })
          .skip(skip)
          .limit(limit),
        this.permissionsModel.countDocuments(query),
      ]);

      return paginateDataUtil(permissions, total, paginationDto);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a specific permission by its ID
   * @param id - The ID of the permission to find
   * @returns The found permission or null if not found
   * @throws HttpException if the query fails
   */
  async getPermissionById(id: string) {
    try {
      const permission = await this.permissionsModel.findById(id).populate({
        path: 'parentId',
        model: Parents.name,
        select: '_id name',
        populate: {
          path: 'app',
          model: Apps.name,
          select: '_id name',
        },
      });

      if (!permission) {
        throw new HttpException('Permission not found', HttpStatus.NOT_FOUND);
      }

      return permission;
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Function to consult the permissions of a position in an app of a company
   * @param companyId - The ID of the company
   * @param appId - The ID of the app
   * @param positionId - The ID of the position
   * @param paginationDto - The pagination options
   * @returns IParentGroup[]
   */
  async getPermissionsByCompanyAppPosition(
    companyId: string,
    appId: string,
    positionId: string,
    paginationDto: PaginationDto,
  ) {
    try {
      // Validate that the app exists
      const [position, app, company, parentsIdsWithApp] = await Promise.all([
        this.positionModel.findById(positionId).select('name description permissions').lean(),
        this.appsModel.findById(appId).select('_id name description').lean(),
        this.companyService.findCompanyById(companyId),
        this.parentService.findByApp(appId),
      ]);

      // Validate that the app exists
      if (!app) {
        throw new HttpException('Application not found', HttpStatus.NOT_FOUND);
      }

      const modulesWithPermissionsMaps = await this.buildModulesWithPermissionsMaps(
        appId,
        companyId,
        [],
        parentsIdsWithApp,
        position,
      );

      const parentMap = modulesWithPermissionsMaps.parentMap;
      const parentNamesMap = modulesWithPermissionsMaps.parentNamesMap;

      // Convert the map to array for the response
      const result = Array.from(parentMap.values());

      const resultPaginated = paginateDataUtil(result, result.length, paginationDto, false);

      return {
        ...resultPaginated,
        parentNames: Array.from(parentNamesMap.values()),
        position: {
          _id: position._id.toString(),
          name: position.name,
          description: position.description,
        },
      };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get Apps by Position ID
   * @param positionId
   * @returns PositionResponseDto
   */
  async getAppsByPositionID(
    positionId: string,
    searchAndPaginationDto: SearchDto,
  ): Promise<{
    positionId: string;
    positionName: string;
    positionDescription: string;
    apps: PaginationResponseDto<Apps>;
  }> {
    try {
      const { search } = searchAndPaginationDto;

      const position = await this.positionModel
        .findById(positionId)
        .select('name description apps')
        .populate({
          path: 'apps',
          model: Apps.name,
          select: '_id name description',
        })
        .populate({
          path: 'permissions',
          model: Permission.name,
          select: '_id action description, parentId',
          populate: {
            path: 'parentId',
            model: Parents.name,
            select: '_id name',
            populate: {
              path: 'app',
              model: Apps.name,
              select: '_id name description',
            },
          },
        })
        .lean<PositionResponseDto>();

      if (!position) {
        throw new HttpException('Position not found', HttpStatus.NOT_FOUND);
      }

      const positionApps = position.apps;

      let appsWithParents = positionApps.map((app) => {
        const parentsWithAccess = position.permissions
          .map((permission) => permission.parentId)
          .filter((parent) => parent?.app && parent.app._id.toString() === app._id.toString());

        return {
          ...app,
          parentsWithAccess,
        };
      });

      if (search) {
        const regex = new RegExp(search, 'i');

        appsWithParents = appsWithParents.filter(
          (app) => regex.test(app.name) || regex.test(app.description ?? ''),
        );
      }

      return {
        positionId: position._id,
        positionName: position.name,
        positionDescription: position.description,
        apps: paginateDataUtil(
          appsWithParents,
          appsWithParents.length,
          searchAndPaginationDto,
          false,
        ),
      };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves all users with exceptions by company ID
   * @param companyId - The ID of the company
   * @returns The users with exceptions by company ID
   * @throws HttpException if the query fails
   */
  async getUserWithExceptionsByCompanyId(companyId: string, pagination: SearchDto) {
    try {
      const { search } = pagination;

      // Validate if the company exists
      await this.companyService.findCompanyById(companyId);

      // Query to users that have at least one permission for this company
      const query: FilterQuery<UserDocument> = {
        companies: companyId,
        //permissions: { $exists: true, $not: { $size: 0 } }, // Users with non-empty permissions
      };

      if (search) {
        query.$or = [
          { fullName: { $regex: search, $options: 'i' } },
          { userName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } },
          { name: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
        ];
      }

      // All users who have at least one permission for the company are obtained
      const initialData = await this.userModel
        .find(query, {
          fullName: 1,
          userName: 1,
          email: 1,
          position: 1,
          permissions: 1,
          profileImages: 1,
          name: 1,
          lastName: 1,
        })
        .populate({
          path: 'position',
          model: Position.name,
          match: {
            companyId: new Types.ObjectId(companyId),
          },
          select: 'name',
          populate: {
            path: 'departmentId',
            model: Department.name,
            select: 'name',
          },
        })
        .populate({
          path: 'permissions',
          model: Permission.name,
          match: {
            companyId: new Types.ObjectId(companyId),
          },
        })
        .lean();

      // Filter users who have exceptions and passed the query filter
      const usersWithExceptions = [];

      initialData.forEach((user) => {
        // If the user has permissions, we count the number of exceptions
        if (user.permissions) {
          usersWithExceptions.push({
            ...user,
            countExceptions: user.permissions.length,
          });
        } else {
          usersWithExceptions.push({
            ...user,
            countExceptions: 0,
          });
        }
      });

      const total = usersWithExceptions.length;

      return paginateDataUtil(usersWithExceptions, total, pagination, false);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Returns all applications to which a user has access by their role and shows the number of exceptions in each one
   * @param companyId - The ID of the company
   * @param userId - The ID of the user
   * @param positionId - The ID of the position
   * @param searchAndPaginationDto - The search and pagination DTO
   * @returns Application with exception count
   */
  async getAppsWithAccessByUser(
    companyId: string,
    userId: string,
    positionId: string,
    searchAndPaginationDto: SearchDto,
  ) {
    try {
      // Validate if the company exists
      if (!positionId) {
        throw new HttpException('positionId is required', HttpStatus.BAD_REQUEST);
      }

      const { search } = searchAndPaginationDto;

      const [position, user] = await Promise.all([
        // Get the applications to which the position has access
        this.positionModel
          .findById(positionId)
          .select('name description apps permissions')
          .populate({
            path: 'apps',
            model: Apps.name,
            select: '_id name description',
          })
          .lean<PositionResponseDto>(),
        // Get the exceptions with which the user counts in that company
        this.userModel
          .findById(userId)
          .populate({
            path: 'permissions',
            model: Permission.name,
            select: '_id companyId parentId',
            match: {
              companyId: new Types.ObjectId(companyId),
            },
            populate: {
              path: 'parentId',
              model: Parents.name,
              select: '_id name app',
              populate: {
                path: 'app',
                model: Apps.name,
                select: '_id name',
              },
            },
          })
          .select('fullName userName email position permissions profileImages name lastName')
          .lean<IUserPermissionsPopulated>(),
      ]);

      // Validate if the position exists
      if (!position) {
        throw new HttpException('Position not found', HttpStatus.NOT_FOUND);
      }

      // Validate if the user exists
      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      // Get the applications to which the user has access
      let appsWithAccess: AppsWithExceptionsByUserDto[] = position.apps.map((app) => {
        // Get the number of exceptions that the user has in the application
        const numberOfExceptions = user.permissions.filter(
          (p) =>
            // Validate if the permission is from the application
            p.parentId.app._id.toString() === app._id.toString() &&
            // Validate if the permission is not from the position
            !(position.permissions as Types.ObjectId[]).some(
              (positionPermId: Types.ObjectId) => positionPermId.toString() === p._id.toString(),
            ),
        ).length;

        return {
          appId: app._id.toString(),
          appName: app.name,
          appDescription: app.description,
          numberOfExceptions,
        };
      });

      // If there is a search, filter the applications
      if (search) {
        const regex = new RegExp(search, 'i');

        appsWithAccess = appsWithAccess.filter(
          (app) => regex.test(app.appName) || regex.test(app.appDescription ?? ''),
        );
      }

      // Paginate the applications
      const paginationResponse = paginateDataUtil(
        appsWithAccess,
        appsWithAccess.length,
        searchAndPaginationDto,
        false,
      );

      // Return the applications with the pagination response
      return {
        ...paginationResponse,
        user: {
          _id: user._id.toString(),
          fullName: user.fullName,
          email: user?.email,
          userName: user?.username,
          name: user?.name,
          lastName: user?.lastName,
          position: {
            _id: position._id.toString(),
            name: position.name,
            description: position.description,
          },
          profileImages: user.profileImages,
        },
      };
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get apps with access by user and app
   * @param userId - The ID of the user
   * @param companyId - The ID of the company
   * @param appId - The ID of the app
   * @param positionId - The ID of the position
   * @param paginationDto - The pagination DTO
   * @returns The apps with access by user and app
   */
  async getAppsWithAccessByUserAndApp(
    userId: string,
    companyId: string,
    appId: string,
    positionId: string,
    paginationDto: PaginationDto,
  ) {
    try {
      // Validate if the position exists, ony validate positionId because others are valiated with Joi on controller
      if (!positionId) {
        throw new HttpException('positionId is required', HttpStatus.BAD_REQUEST);
      }

      // Get the user, position and app data
      const [user, position, app, company, parentsIdsWithApp] = await Promise.all([
        this.userModel.findById(userId).select('fullName userName email permissions').lean(),
        this.positionModel.findById(positionId).select('name description permissions').lean(),
        this.appsModel.findById(appId).select('name description').lean(),
        this.companyService.findCompanyById(companyId),
        this.parentService.findByApp(appId),
      ]);

      // Validate if the user exists
      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      // Validate if the position exists
      if (!position) {
        throw new HttpException('Position not found', HttpStatus.NOT_FOUND);
      }

      // Validate if the app exists
      if (!app) {
        throw new HttpException('App not found', HttpStatus.NOT_FOUND);
      }

      // Get the user permissions
      const userPermissions = user.permissions;

      // Build the permissions map
      const modulesWithPermissionsMaps = await this.buildModulesWithPermissionsMaps(
        appId,
        companyId,
        userPermissions,
        parentsIdsWithApp,
        position,
      );

      // Get the permissions map
      const parentMap = modulesWithPermissionsMaps.parentMap;
      const parentNamesMap = modulesWithPermissionsMaps.parentNamesMap;

      // Convert the map to array for the response
      const result = Array.from(parentMap.values());

      // Paginate the permissions
      const resultPaginated = paginateDataUtil(result, result.length, paginationDto, false);

      return {
        ...resultPaginated,
        parentNames: Array.from(parentNamesMap.values()),
        position: {
          _id: position._id.toString(),
          name: position.name,
          description: position.description,
        },
        app: {
          _id: app._id.toString(),
          name: app.name,
          description: app.description,
        },
        user: {
          _id: user._id.toString(),
          fullName: user.fullName,
          email: user.email,
          userName: user.userName,
        },
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates an existing permission
   * @param id - The ID of the permission to update
   * @param permission - The new permission data
   * @returns The updated permission
   * @throws HttpException if the update fails
   */
  async updatePermission(id: string, permission: UpdatePermissionDto) {
    try {
      await this.getPermissionById(id);

      return await this.permissionsModel.findByIdAndUpdate(id, permission, { new: true });
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Adds or removes permissions to a position
   * @param addOrRemovePermissionsToPositionDto - The DTO containing position ID and permissions
   * @returns The updated position with its new permissions
   * @throws HttpException if the operation fails
   */
  async addOrRemovePermissionsToPosition(
    addOrRemovePermissionsToPositionDto: AddOrRemovePermissionsToPositionDto,
  ) {
    try {
      const { positionId, permissions, action } = addOrRemovePermissionsToPositionDto;

      const position = await this.positionService.findPositionById(positionId.toString());

      const companyParentIds = JSON.parse(JSON.stringify(position.companyId)).parents || [];

      await this.validatePermissionsNotRepeated(permissions);

      const permissionsValidated = await this.validatePermissionsExist(permissions);

      await this.validIfPermisionHasSameAppThanPosition(permissionsValidated, position);

      await this.validIfPermissionIsFromCompany(permissionsValidated, companyParentIds);

      const currentPermissionIds = position.permissions.map((p) => p._id.toString());

      const query = this.buildPermissionUpdateQuery(action, permissions, currentPermissionIds);

      const result = await this.positionModel
        .findByIdAndUpdate(positionId, query, { new: true })
        .populate({
          path: 'permissions',
          model: Permission.name,
        });

      this.cacheInvalidationService.emitPositionPermissionsChanged();

      return result;
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Adds or removes permissions to a user
   * @param addOrRemovePermissionsToUserDto - The DTO containing user ID and permissions
   * @returns The updated user with its new permissions
   * @throws HttpException if the operation fails
   */
  async addOrRemovePermissionsToUser(
    addOrRemovePermissionsToUserDto: AddOrRemovePermissionsToUserDto,
  ) {
    try {
      const { userId, permissions, action } = addOrRemovePermissionsToUserDto;

      const user = (await this.userService.findUserById(userId.toString())) as UserDocument;

      const companyParentIds = user.companies
        .map((company) => JSON.parse(JSON.stringify(company)).parents.map((p) => p._id))
        .flat();

      await this.validatePermissionsNotRepeated(permissions);

      const permissionsValidated = await this.validatePermissionsExist(permissions);

      await this.validIfPermissionIsFromCompany(permissionsValidated, companyParentIds);

      const currentPermissionIds = user.permissions.map((p) => p._id.toString());

      const query = this.buildPermissionUpdateQuery(action, permissions, currentPermissionIds);

      const result = await this.userModel.findByIdAndUpdate(userId, query, { new: true }).populate({
        path: 'permissions',
        model: Permission.name,
      });

      await this.cacheInvalidationService.emitUserPositionChanged(userId);

      return result;
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes a permission from the system
   * @param id - The ID of the permission to delete
   * @returns The deleted permission
   * @throws HttpException if the deletion fails
   */
  async deletePermission(id: string) {
    try {
      await this.getPermissionById(id);

      return await this.permissionsModel.findByIdAndDelete(id);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Builds the query to update the permissions of a position or user
   * @param action - The action to add or remove permissions
   * @param permissionIds - The IDs of the permissions to add or remove
   * @param currentPermissionIds - The IDs of the current permissions of the position or user
   * @returns The query to update the permissions of a position or user
   */
  private buildPermissionUpdateQuery(
    action: AddOrRemoveQuery,
    permissionIds: string[],
    currentPermissionIds: string[],
  ): Record<string, unknown> {
    const query: Record<string, unknown> = {};

    if (action === AddOrRemoveQuery.ADD) {
      const existing = permissionIds.filter((id) => currentPermissionIds.includes(id));

      if (existing.length > 0) {
        throw new BadRequestException(
          `One or more permissions already exist: ${existing.join(', ')}`,
        );
      }

      query.$addToSet = { permissions: { $each: permissionIds } };
    } else if (action === AddOrRemoveQuery.REMOVE) {
      const notFound = permissionIds.filter((id) => !currentPermissionIds.includes(id));

      if (notFound.length > 0) {
        throw new BadRequestException(
          `One or more permissions were not found: ${notFound.join(', ')}`,
        );
      }

      query.$pull = { permissions: { $in: permissionIds } };
    } else {
      throw new BadRequestException(`Invalid action "${action}". Use "add" or "remove".`);
    }

    return query;
  }

  /**
   * Validates that the permissions exist
   * @param ids - The IDs of the permissions to validate
   * @returns The found permissions
   * @throws NotFoundException if the permissions are not found
   */
  private async validatePermissionsExist(ids: string[]): Promise<PermissionResponseDto[]> {
    const found = await this.permissionsModel
      .find({
        _id: { $in: ids.map((id) => id.toString()) },
      })
      .populate({
        path: 'parentId',
        model: Parents.name,
        populate: {
          path: 'app',
          model: Apps.name,
        },
      })
      .lean<PermissionResponseDto[]>();

    const foundIds = found.map((f) => f._id.toString());
    const missing = ids.filter((id) => !foundIds.includes(id.toString()));

    if (missing.length > 0) {
      throw new NotFoundException(`Permissions not found: ${missing.join(', ')}`);
    }

    return found;
  }

  /**
   * Validates that the permissions have the same app than the position
   * @param permissions - The permissions to validate
   * @param position - The position to validate
   * @returns The found permissions
   * @throws HttpException if the permissions do not have the same app than the position
   */
  private async validIfPermisionHasSameAppThanPosition(
    permissions: PermissionResponseDto[],
    position: any,
  ) {
    permissions.forEach((permission: PermissionResponseDto) => {
      const positionApps = position?.companyId?.apps || position?.apps;

      if (!positionApps || positionApps.length === 0) {
        throw new HttpException('Position company has no apps', HttpStatus.BAD_REQUEST);
      }

      const permissionAppId = permission.parentId.app._id.toString();

      const positionApp = positionApps.find(
        (appId) => appId._id.toString() === permissionAppId.toString(),
      );

      if (!positionApp) {
        throw new HttpException(
          `Permission ${permission._id} app does not match position app ${permission.parentId.app.name}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    });
  }

  /**
   * Validates that the permissions are not repeated
   * @param permissions - The permissions to validate
   * @returns The found permissions
   * @throws BadRequestException if the permissions are repeated
   */
  private async validatePermissionsNotRepeated(permissions: string[]): Promise<void> {
    for (const permission of permissions) {
      const permissionCount = permissions.filter((p) => p.toString() === permission.toString());

      if (permissionCount.length > 1) {
        throw new BadRequestException(`Permission ${permission.toString()} is repeated`);
      }
    }
  }

  /**
   * Validates that the permissions belong to the company or its ancestors
   * @param permissions - The permissions to validate
   * @param companyParentIds - The parent IDs of the company
   * @returns The found permissions
   * @throws BadRequestException if the permissions do not belong to the company or its ancestors
   */
  private async validIfPermissionIsFromCompany(
    permissions: PermissionResponseDto[],
    companyParentIds: Types.ObjectId[],
  ): Promise<void> {
    const parentCompanyIds = companyParentIds.map((id) => id.toString());

    const invalidPermissions = permissions.filter(
      (permission) => !parentCompanyIds.includes(permission.parentId?._id.toString()),
    );

    if (invalidPermissions.length > 0) {
      const invalidPermissionNames = invalidPermissions.map((p) => p.action || p._id);

      throw new BadRequestException(
        `Permissions parents do not belong to the company: ${invalidPermissionNames.join(', ')}, please add the parents to the company`,
      );
    }
  }

  /**
   * Builds a map of modules with permissions
   * @param appId - The ID of the app
   * @param companyId - The ID of the company
   * @param positionId - The ID of the position
   * @param permissions - The permissions to build the map
   * @returns The map of modules with permissions
   */
  private async buildModulesWithPermissionsMaps(
    appId: string,
    companyId: string,
    userPermissions: Types.ObjectId[] = [],
    parentsIdsWithApp: Types.ObjectId[],
    position: Position,
  ): Promise<ModulesWithPermissionsMaps> {
    try {
      const permissions = await this.permissionsModel
        .find({
          companyId: new Types.ObjectId(companyId),
          parentId: { $in: parentsIdsWithApp },
        })
        .populate({
          path: 'parentId',
          model: Parents.name,
          populate: {
            path: 'app',
            model: Apps.name,
            select: '_id name description',
          },
        })
        .populate({
          path: 'companyId',
          model: Company.name,
          select: 'name',
        })
        .select('_id name description parentId companyId action')
        .lean<Array<IPermission & { parentId: IParent & { app: IApp } }>>();

      if (!permissions || permissions.length === 0) {
        throw new HttpException('Permissions not found', HttpStatus.NOT_FOUND);
      }

      if (!position) {
        throw new HttpException('Position not found', HttpStatus.NOT_FOUND);
      }

      const positionPermissions = position.permissions;

      // Create a map to group permissions by module (parent)
      const parentMap = new Map<string, IParentGroup>();
      const parentNamesMap = new Map<string, string>();

      // Iterate through each permission
      permissions.forEach((permission) => {
        // If it does not have a module, skip it
        if (!permission.parentId || typeof permission.parentId === 'string') return;

        // If the permission does not belong to the application, skip it
        if (permission.parentId.app._id.toString() !== appId) return;

        const parentId = permission.parentId._id.toString();
        const parentName = permission.parentId.name;

        // Search if the module already exists in the map
        let parentGroup = parentMap.get(parentId);

        // If it does not exist, create a new one
        if (!parentGroup) {
          parentGroup = {
            parentId: parentId, // Module ID
            nameParent: parentName, // Module name
            permissions: [], // Empty list of permissions
          };
          parentMap.set(parentId, parentGroup); // Save in the map
          parentNamesMap.set(parentId, parentName);
        }

        // Search if the permission exists in the position
        const hasPermission = positionPermissions.some(
          (p) => p._id.toString() === permission._id.toString(),
        );

        let isException = false;

        // If there are permissions, check if the permission is an exception
        if (userPermissions.length > 0 && !hasPermission) {
          isException = userPermissions.some((p) => p.toString() === permission._id.toString());
        }

        // Add the permission to the module
        parentGroup.permissions.push({
          companyId: permission.companyId._id.toString(),
          permissionId: permission._id.toString(),
          descriptionPermission: permission.description || '',
          action: permission.action,
          status: hasPermission,
          isException: isException,
        });
      });

      const modulesWithPermissionsMaps: ModulesWithPermissionsMaps = {
        parentMap,
        parentNamesMap,
      };

      return modulesWithPermissionsMaps;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
}
