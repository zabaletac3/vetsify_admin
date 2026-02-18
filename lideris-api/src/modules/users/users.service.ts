import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import AssignedPositionDto from '@shared/dtos/users/assigned-position.dto';
import AssignedRoleDto from '@shared/dtos/users/assigned-role.dto';
import AssignedSalaryConfigDto from '@shared/dtos/users/assigned-salary-config.dto';
import { ChangeUserPasswordDto } from '@shared/dtos/users/change-user-password-.dto';
import { CreateUserDto } from '@shared/dtos/users/create-user.dto';
import { FilterUsersDto } from '@shared/dtos/users/filter-users.dto';
import { AdminRegisterUserDto } from '@shared/dtos/users/register-user.dto';
import { UpdateUserDto } from '@shared/dtos/users/update-user.dto';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { Permission, PermissionDocument } from '@shared/schemas/permission.schema';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import { Role, RoleDocument } from '@shared/schemas/role.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { hashPassword, validatePassword } from '@shared/utils/hash-password.util';
import { FilterQuery, Model, Types, UpdateQuery } from 'mongoose';
import { ChangeEmailDto, ChangeEmailRequestDto } from '@shared/dtos/users/change-email.dto';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';
import { Apps, AppsDocument } from '@shared/schemas/apps.schema';
import { AppResponse } from '@shared/interfaces/apps.interface';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { CacheInvalidationService } from '@shared/services/cache-invalidation.service';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { ParentScope } from '@shared/enum/position.enum';
import { PermissionsCacheProvider } from '@shared/providers/permissions-cache.provider';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  constructor(
    private readonly eventEmitter: EventEmitter2,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(Position.name) private readonly positionModel: Model<PositionDocument>,
    @InjectModel(Parents.name) private readonly parentsModel: Model<ParentsDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    private readonly cacheInvalidationService: CacheInvalidationService,
    private readonly permissionsCache: PermissionsCacheProvider,
  ) {}

  private sharedPopulate = [
    {
      path: 'role',
      model: Role.name,
    },
    {
      path: 'position',
      model: Position.name,
      populate: [
        {
          path: 'departmentId',
          model: Department.name,
        },
        {
          path: 'permissions',
          model: Permission.name,
          populate: {
            path: 'parentId',
            model: Parents.name,
            populate: {
              path: 'app',
              model: Apps.name,
            },
          },
        },
        {
          path: 'parentScopes.parentId',
          model: Parents.name,
          select: 'name',
        },
      ],
    },
    {
      path: 'companies',
      model: Company.name,
      populate: [
        {
          path: 'apps',
          model: Apps.name,
        },
        {
          path: 'parents',
          model: Parents.name,
        },
      ],
    },
    {
      path: 'companySelected',
      model: Company.name,
      populate: [
        {
          path: 'apps',
          model: Apps.name,
        },
        {
          path: 'parents',
          model: Parents.name,
        },
      ],
    },
    {
      path: 'permissions',
      model: Permission.name,
      populate: {
        path: 'parentId',
        model: Parents.name,
        populate: {
          path: 'app',
          model: Apps.name,
        },
      },
    },
  ];

  /**
   * Creates a new user in the system
   * @param createUserDto - Data transfer object containing user creation information
   * @returns Promise containing the newly created user document
   * @throws HttpException if creation fails
   */
  async createUser(createUserDto: CreateUserDto): Promise<UserDocument> {
    try {
      // Hash password
      createUserDto.password = await hashPassword(createUserDto.password);

      // Create user
      const user = new this.userModel(createUserDto);

      // Check if email already exists
      const userEmailExist = await this.userModel.findOne({ email: createUserDto.email });

      if (userEmailExist) {
        throw new HttpException('Email already exists', HttpStatus.BAD_REQUEST);
      }

      // Asign profile image and user name
      const { userName, profileImages } = this.asignedProfileImageAndUserName(
        createUserDto.fullName,
      );

      user.userName = userName;
      user.profileImages = profileImages;
      user.companySelected = user.companies[0];

      return user.save();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Registers a new user in the system
   * @param registerUser - Data transfer object containing user registration information
   * @returns Promise containing the newly created user document
   * @throws HttpException if registration fails
   */
  async registerUserAdmin(registerUser: AdminRegisterUserDto): Promise<UserDocument> {
    try {
      // Create user
      const user = new this.userModel(registerUser);

      // Check if email already exists
      const userEmailExist = await this.userModel.findOne({ email: registerUser.email });

      if (userEmailExist) {
        throw new HttpException('Email already exists', HttpStatus.BAD_REQUEST);
      }

      // Asign profile image and user name
      const { userName, profileImages } = this.asignedProfileImageAndUserName(
        registerUser.fullName,
      );

      if (registerUser.password) {
        registerUser.password = await hashPassword(registerUser.password);
      }

      user.userName = userName;
      user.profileImages = profileImages;
      // user.isActive = false;
      // user.changePasswordRequested = true;

      const newUser = await user.save();

      this.eventEmitter.emit('user.admin.created', newUser._id.toString());

      return user;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Registers user application activity
   * @param userId - User's unique identifier
   * @param appName - Name of the application
   * @returns Promise containing the updated user document
   * @throws HttpException if user not found or company selected not found
   */
  async registerUserApplicationActivity(userId: string, appName: string): Promise<void> {
    try {
      const user = await this.findUserById(userId);

      const { companySelected, historyApps } = user;

      if (!companySelected?._id) {
        throw new HttpException('Not found company selected', HttpStatus.NOT_FOUND);
      }

      const existingAppRecord = historyApps.find(
        (app) =>
          app.name === appName && app.companyId?.toString() === companySelected._id.toString(),
      );

      if (existingAppRecord) {
        await this.userModel.updateOne(
          {
            _id: userId,
            'historyApps.name': appName,
            'historyApps.companyId': companySelected._id,
          },
          { $set: { 'historyApps.$.timestamp': new Date() } },
        );
      } else {
        await this.userModel.updateOne(
          { _id: userId },
          {
            $push: {
              historyApps: {
                name: appName,
                companyId: new Types.ObjectId(companySelected._id.toString()),
                timestamp: new Date(),
              },
            },
          },
        );
      }
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves all active users from the system
   * @param paginationDto - The pagination options
   * @param filterUsersDto - The filter options
   * @returns Promise containing an array of user documents
   * @throws HttpException if query fails
   */
  async findAllUsers(
    paginationDto: PaginationDto,
    filterUsersDto?: FilterUsersDto,
    abacFilters?: AbacFilter,
  ): Promise<PaginationResponseDto<UserDocument>> {
    try {
      const { skip = 0, limit = 10 } = paginationDto;

      const filters = this.getUserFilters(filterUsersDto);

      console.log(JSON.stringify(filters, null, 2));

      const [users, total] = await Promise.all([
        this.userModel
          .find(filters)
          .populate(this.sharedPopulate)
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 })
          .lean(),
        this.userModel.countDocuments(filters),
      ]);

      const paginatedUsers = paginateDataUtil(users, total, paginationDto);

      return paginatedUsers;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a user by their email address
   * @param email - Email address to search for
   * @returns Promise containing the user document if found, null otherwise
   * @throws HttpException if query fails
   */
  async findUserByEmail(email: string): Promise<UserDocument | null> {
    try {
      const user = await this.userModel.findOne({ email }).populate(this.sharedPopulate);

      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      return user;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a user by their unique identifier
   * @param userId - User's unique identifier
   * @returns Promise containing the user document if found, null otherwise
   * @throws HttpException if query fails
   */
  async findUserById(userId: string): Promise<UserDocument | null> {
    try {
      const user = await this.userModel.findById(userId).populate(this.sharedPopulate);

      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      return user;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a user with their associated roles and permissions
   * @param userId - User's unique identifier
   * @returns Promise containing the populated user document
   */
  async findByIdWithRolesAndPermissions(userId: string): Promise<UserDocument> {
    return this.userModel
      .findOne(
        { _id: userId },
        {
          role: 1,
          permissions: 1,
          companies: 1,
          position: 1,
          companySelected: 1,
        },
      )
      .populate('role', 'name')
      .populate({
        path: 'permissions',
        select: '-__v -createdAt -updatedAt',
        populate: {
          path: 'parentId',
          select: 'name _id',
          populate: {
            path: 'app',
            select: 'name _id',
          },
        },
      })
      .populate('companies')
      .populate({
        path: 'position',
        model: Position.name,
        populate: [
          {
            path: 'parentScopes.parentId',
            model: Parents.name,
            select: 'name _id',
          },
          {
            path: 'permissions',
            select: '-__v -createdAt -updatedAt',
            populate: {
              path: 'parentId',
              select: 'name _id',
              populate: {
                path: 'app',
                select: 'name _id',
              },
            },
          },
        ],
      })
      .populate('companySelected')
      .lean();
  }

  /**
   * Updates user information with field-specific rules. Handles special cases for email,
   * password, companyId, and profileImages.
   *
   * @param userId User to update
   * @param updateUserDto Update data with special behaviors:
   *   - Email: Must be sent alone, triggers OTP verification
   *   - Password: Auto-hashed
   *   - CompanyId: Merged with existing
   *   - ProfileImages: Appended to existing
   * @param requestUserId (Optional) Requester ID for authorization
   *
   * @returns Updated user or email change confirmation
   * @throws HttpException on errors (404 Not Found, 403 Forbidden, 400 Bad Request)
   *
   * @note Only admins or users themselves can update profiles
   */
  async updateUser(
    userId: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserDocument | { message: string } | null> {
    try {
      const user = await this.findUserById(userId);

      let oldCompanySelected: string | null = null;

      // Hash password
      if (updateUserDto.password) {
        updateUserDto.password = await hashPassword(updateUserDto.password);
      }

      if (updateUserDto.companies && updateUserDto.companies.length > 0) {
        const user = await this.userModel.findById(userId);

        if (!user) {
          throw new HttpException('User not found', HttpStatus.NOT_FOUND);
        }

        const existingCompanyIds = user.companies?.map((id) => id.toString()) || [];

        const newCompanyIds = updateUserDto.companies?.map((id) => id.toString()) || [];

        // Is la cinmania que llega del dto ya existe en el ussuario erro de que ya existe
        const companyExists = existingCompanyIds.some((id) => newCompanyIds.includes(id));

        if (companyExists) {
          throw new HttpException('Company already exists', HttpStatus.BAD_REQUEST);
        }

        const mergedCompanyIds = Array.from(new Set([...existingCompanyIds, ...newCompanyIds]));

        updateUserDto.companies = mergedCompanyIds as unknown as Types.ObjectId[];
      }

      if (updateUserDto.profileImages) {
        return this.userModel.findByIdAndUpdate(
          userId,
          {
            $push: {
              profileImages: updateUserDto.profileImages,
            },
          },
          { new: true },
        );
      }

      const updateQuery: UpdateQuery<UserDocument> = { ...updateUserDto };

      if (updateUserDto.companySelected) {
        const companyExists = await this.companyModel.exists({
          _id: updateUserDto.companySelected,
        });

        if (!companyExists) {
          throw new HttpException('Company selected not found', HttpStatus.BAD_REQUEST);
        }

        const existingCompanySelected = user.companies.some((company) => {
          // console.log(company._id.toString());
          // console.log(updateUserDto.companySelected.toString());

          return company._id.toString() === updateUserDto.companySelected.toString();
        });

        // console.log(existingCompanySelected);

        if (!existingCompanySelected) {
          throw new HttpException('Company selected not found', HttpStatus.BAD_REQUEST);
        }

        oldCompanySelected = user.companySelected.toString();
      }

      const operationsMap = {
        addFavoriteApps: { $addToSet: { favoriteApps: { $each: updateUserDto.addFavoriteApps } } },
        removeFavoriteApps: {
          $pull: { favoriteApps: { $in: updateUserDto.removeFavoriteApps } },
        },
      };

      Object.entries(operationsMap).forEach(([key, operation]) => {
        if (updateUserDto?.[key]) {
          Object.assign(updateQuery, operation);
        }
      });

      const updatedUser = await this.userModel
        .findByIdAndUpdate(userId, updateQuery, { new: true })
        .exec();

      if (!updatedUser) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      const userWithAppsAndParents = await this.getUserWithAppsAndParents(userId);

      if (
        updateUserDto.companySelected &&
        oldCompanySelected !== updateUserDto.companySelected.toString()
      ) {
        this.eventEmitter.emit('user.company.selected.changed', userId);
      }

      return userWithAppsAndParents;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft deletes a user by marking them as inactive
   * @param userId - User's unique identifier
   * @returns Promise containing the deactivated user document
   * @throws HttpException if deletion fails
   */
  async deleteUser(userId: string): Promise<UserDocument | null> {
    try {
      return this.userModel.findOneAndUpdate(
        { _id: userId },
        { isActive: false, deletedAt: new Date() },
        { new: true },
      );
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Resets a user's password and clears OTP-related fields
   * @param userId - User's unique identifier
   * @param newPassword - New password to set
   * @returns Promise containing the updated user document
   * @throws HttpException if user not found or update fails
   */
  async recoveryPassword(
    userId: string,
    newPassword: string,
    activateUser?: boolean,
    changePasswordRequested?: boolean,
  ): Promise<User> {
    try {
      const user = await this.userModel.findById(userId).exec();

      if (!user) {
        throw new HttpException('USER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      const values: any = {
        password: await hashPassword(newPassword),
        otpCode: null,
        otpExpireAt: null,
      };

      if (activateUser !== undefined) {
        values.isActive = activateUser;
      }

      if (changePasswordRequested !== undefined) {
        values.changePasswordRequested = changePasswordRequested;
      }

      return this.userModel.findByIdAndUpdate(
        {
          _id: userId,
        },
        {
          ...values,
        },
        {
          new: true,
        },
      );
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Assigns a role to a user and copies associated permissions and allowed modules
   * @param assignRoleDto - Data transfer object containing user and role IDs
   * @returns Promise containing the updated user document
   * @throws HttpException if role/user not found or assignment fails
   */
  async assignRoleToUser(assignRoleDto: AssignedRoleDto): Promise<UserDocument> {
    try {
      // Get the role with its permissions and modules
      const role = await this.roleModel
        .findById(assignRoleDto.roleId)
        .populate('permissions')
        .populate('modulesAllowed')
        .exec();

      if (!role) {
        throw new HttpException('Role not found', HttpStatus.NOT_FOUND);
      }

      // Update user with role, its permissions and allowed modules
      const updatedUser = await this.userModel.findByIdAndUpdate(
        assignRoleDto.userId,
        {
          role: new Types.ObjectId(assignRoleDto.roleId),
          permissions: role?.permissions || [],
          modulesAllowed: role?.modulesAllowed || [],
        },
        { new: true },
      );

      if (!updatedUser) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      return updatedUser;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Assigns a position to a user
   * @param assignedPositionDto - Data transfer object containing user and position IDs
   * @returns Promise containing the updated user document
   * @throws HttpException if assignment fails
   */
  async assignPositionToUser(assignedPositionDto: AssignedPositionDto): Promise<UserDocument> {
    try {
      // Actualizzr el position del ususairo, es un array de ids
      const updatedUser = await this.userModel.findByIdAndUpdate(
        assignedPositionDto.userId,
        {
          $push: { position: assignedPositionDto.positionId },
        },
        { new: true },
      );

      if (!updatedUser) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      this.cacheInvalidationService.emitUserPositionChanged(assignedPositionDto.userId);

      return updatedUser;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Assigns a salary configuration to a user
   * @param assignedSalaryConfigDto - Data transfer object containing user and salary config IDs
   * @returns Promise containing the updated user document
   * @throws HttpException if assignment fails
   */
  async assignSalaryConfigToUser(
    assignedSalaryConfigDto: AssignedSalaryConfigDto,
  ): Promise<UserDocument> {
    try {
      const updatedUser = await this.userModel.findByIdAndUpdate(
        assignedSalaryConfigDto.userId,
        {
          salaryConfig: assignedSalaryConfigDto.salaryConfigId,
        },
        { new: true },
      );

      if (!updatedUser) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      return updatedUser;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Changes the password of a user
   * @param changeUserPasswordDto - Data transfer object containing user ID, old password, and new password
   * @returns Promise containing the updated user document
   * @throws HttpException if user not found or update fails
   */
  async changePassword(userId: string, changeUserPasswordDto: ChangeUserPasswordDto) {
    try {
      if (changeUserPasswordDto.newPassword === changeUserPasswordDto.oldPassword) {
        throw new HttpException(
          'New password must be different from the old password',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (changeUserPasswordDto.newPassword !== changeUserPasswordDto.confirmNewPassword) {
        throw new HttpException(
          'New password and confirm new password must be the same',
          HttpStatus.BAD_REQUEST,
        );
      }

      const user = await this.findUserById(userId);

      const isCurrentPasswordValid = await validatePassword(
        changeUserPasswordDto.oldPassword,
        user.password,
      );

      if (!isCurrentPasswordValid) {
        throw new HttpException('Current password is incorrect', HttpStatus.UNAUTHORIZED);
      }

      const newPasswordHashed = await hashPassword(changeUserPasswordDto.newPassword);

      await this.userModel.findByIdAndUpdate(userId, { password: newPasswordHashed });

      return { message: 'Password changed successfully' };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async changeEmailRequest(changeEmailRequestDto: ChangeEmailRequestDto) {
    try {
      const user = await this.findUserById(changeEmailRequestDto.userId);

      if (user.email !== changeEmailRequestDto.email) {
        throw new HttpException('Email does not match', HttpStatus.UNAUTHORIZED);
      }

      this.eventEmitter.emit('otp-change-email-request', {
        userId: changeEmailRequestDto.userId,
        email: changeEmailRequestDto.email,
      });

      await this.userModel.findByIdAndUpdate(user._id, {
        requestMailChange: true,
      });

      return {
        message: 'Request email sent successfully, check for instructions',
      };
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async sendOptToNewMail(changeNewEmailRequestDto: ChangeEmailDto) {
    try {
      const user = await this.findUserById(changeNewEmailRequestDto.userId);

      if (user.otpCode !== null) {
        throw new HttpException('You must validate previous OTP code', HttpStatus.BAD_REQUEST);
      }

      if (changeNewEmailRequestDto.newEmail === user.email) {
        throw new HttpException(
          'New email must be different from the current email',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (!user.requestMailChange) {
        throw new HttpException(
          'You have not requested to change your email',
          HttpStatus.BAD_REQUEST,
        );
      }

      this.eventEmitter.emit('otp-new-email-request', {
        userId: changeNewEmailRequestDto.userId,
        email: changeNewEmailRequestDto.newEmail,
      });

      return {
        message: 'Request email sent successfully, check for instructions',
      };
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async changeEmail(changeEmailDto: ChangeEmailDto) {
    try {
      const user = await this.findUserById(changeEmailDto.userId);

      if (user.otpCode !== null) {
        throw new HttpException('You must validate previous OTP code', HttpStatus.BAD_REQUEST);
      }

      if (!user.requestMailChange) {
        throw new HttpException(
          'You have not requested to change your email',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (user.pendingEmail !== changeEmailDto.newEmail) {
        throw new HttpException('New email does not match', HttpStatus.UNAUTHORIZED);
      }

      await this.userModel.findByIdAndUpdate(user._id, {
        email: changeEmailDto.newEmail,
        pendingEmail: null,
        requestMailChange: false,
      });

      return { message: 'Email changed successfully' };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets a user with their apps and parents
   * @param userid - User's unique identifier
   * @returns Promise containing the user data with apps and parents
   * @throws HttpException if user not found or transformation fails
   */
  async getUserWithAppsAndParents(userid: string) {
    try {
      const user = await this.userModel.findById(userid).populate({
        path: 'position',
        model: Position.name,
        populate: [
          {
            path: 'departmentId',
            model: Department.name,
          },
          {
            path: 'permissions',
            model: Permission.name,
            populate: {
              path: 'parentId',
              model: Parents.name,
              populate: {
                path: 'app',
                model: Apps.name,
              },
            },
          },
        ],
      });

      const userObject = JSON.parse(JSON.stringify(user));

      // 1. Get existing user permissions (if any)
      const existingPermissions = user.permissions || [];

      // 2. Get position permissions
      const positionPermissions = [];

      userObject.position?.forEach((position) => {
        if (position?.companyId.toString() === user.companySelected?._id.toString()) {
          positionPermissions.push(...(position.permissions || []));
        }
      });

      // 3. Merge without duplicates using a Map
      const uniquePermissionsMap = new Map();

      // Add existing user permissions first
      existingPermissions.forEach((perm) => {
        if (perm?._id) {
          uniquePermissionsMap.set(perm._id.toString(), perm);
        }
      });

      // Add position permissions (overwrite if duplicates)
      positionPermissions.forEach((perm) => {
        if (perm?._id) {
          uniquePermissionsMap.set(perm._id.toString(), perm);
        }
      });

      // Convert the Map back to an array
      const combinedPermissions = Array.from(uniquePermissionsMap.values());

      // Assign the combined permissions to the user
      user.permissions = combinedPermissions;

      // Populate additional information
      const populateUser = await user.populate(this.sharedPopulate);

      return this.transDataWithAppsAndParents(populateUser);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Transforms user data to include apps and parents
   * @param user - User document
   * @returns Promise containing the transformed user data
   * @throws HttpException if transformation fails
   */
  async transDataWithAppsAndParents(user: UserDocument) {
    const userObject = JSON.parse(JSON.stringify(user));

    delete userObject.loginHistory;

    const appResponses: AppResponse[] = [];
    const companySelected = userObject.companySelected;
    const permissions = userObject.permissions;
    const companyApps = (companySelected as unknown as CompanyDocument)?.apps;
    const companyParents = (companySelected as unknown as CompanyDocument)?.parents || [];
    const favoriteApps = userObject.favoriteApps || [];
    const historyApps = userObject.historyApps || [];

    // First, we group parents by app to know which parents each app has in the company
    const appParentsMap = new Map();

    companyParents.forEach((parent: any) => {
      const appId = parent.app.toString();
      const appParents = appParentsMap.get(appId) || [];

      appParents.push({
        id: parent._id.toString(),
        name: parent.name,
      });
    });

    // Now we filter the apps that the user has permission to see
    // An app should only be shown if the user has at least one permission for each parent of that app
    if (companyApps) {
      const filteredApps = companyApps.filter((app: any) => {
        const appId = app._id.toString();
        const appParents = appParentsMap.get(appId) || [];

        // If the app has no parents in the company, we check if the user has any permission for this app
        if (appParents.length === 0) {
          return permissions.some((permission: any) => {
            const permissionAppId =
              permission.parentId.app._id?.toString?.() || permission.parentId.app?.toString?.();

            return permissionAppId === appId;
          });
        }

        // If the app has parents, we verify that the user has permissions for at least one of them
        const userHasPermissionForApp = appParents.some((parent) => {
          return permissions.some((permission: any) => {
            const permissionParentId =
              permission.parentId._id?.toString?.() || permission.parentId?.toString?.();

            return permissionParentId === parent.id;
          });
        });

        return userHasPermissionForApp;
      }) as unknown as AppsDocument[];

      // Process each filtered app
      for (const app of filteredApps) {
        const appResponse: AppResponse = {
          companyId: companySelected._id.toString(),
          appName: app.name,
          parents: [],
        };

        const validAppId = app._id.toString();

        // Filter permissions that correspond to this app and valid parents of the company
        const permissionsApp = permissions.filter((permission: any) => {
          const permissionAppId =
            permission.parentId.app._id?.toString?.() || permission.parentId.app?.toString?.();
          const permissionParentId =
            permission.parentId._id?.toString?.() || permission.parentId?.toString?.();

          return (
            permissionAppId === validAppId &&
            companyParents.some((parent: any) => parent._id?.toString() === permissionParentId)
          );
        }) as unknown as PermissionDocument[];

        // Group permissions by parent
        const groupedParents: Record<string, string[]> = {};

        for (const permission of permissionsApp) {
          const parentName = (permission.parentId as unknown as ParentsDocument).name;
          const action = permission.action;

          if (!groupedParents[parentName]) {
            groupedParents[parentName] = [];
          }

          if (!groupedParents[parentName].includes(action)) {
            groupedParents[parentName].push(action);
          }
        }

        // Add parents with their permissions to the app response
        for (const [name, can] of Object.entries(groupedParents)) {
          appResponse.parents.push({ name, can });
        }

        // Only add the app if it has at least one parent with permissions
        if (appResponse.parents.length > 0) {
          appResponses.push(appResponse);
        }
      }
      // Filter user's favorite apps that they have permission to see for the selected company
      const favoriteAppsFiltered = favoriteApps.filter((favoriteApp) => {
        const isAppInCompany = appResponses.some(
          (app) =>
            app.appName === favoriteApp.name &&
            app.companyId.toString() === favoriteApp.companyId.toString(),
        );

        if (isAppInCompany) {
          return favoriteApp;
        }
      });

      userObject.favoriteApps = favoriteAppsFiltered;

      // Filter apps in user's history that they have permission to see for the selected company
      const historyAppsFiltered = historyApps.filter((historyApp) => {
        const isAppInCompany = appResponses.some(
          (app) =>
            app.appName === historyApp.name &&
            app.companyId.toString() === historyApp.companyId.toString(),
        );

        if (isAppInCompany) {
          return historyApp;
        }
      });

      userObject.historyApps = historyAppsFiltered;

      // delete userObject.permissions;
      delete userObject.password;

      return {
        ...userObject,
        apps: appResponses,
      };
    }
  }

  private asignedProfileImageAndUserName(fullName: string) {
    return {
      userName: fullName
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\s+(.)/g, (_, group1) => group1.toUpperCase()),
      profileImages: [''],
    };
  }

  private getUserFilters(filterUsersDto: FilterUsersDto) {
    if (!filterUsersDto) {
      return {};
    }

    const filters: FilterQuery<UserDocument> = {};

    if (filterUsersDto.text) {
      filters.$or = [
        { fullName: { $regex: filterUsersDto.text, $options: 'i' } },
        { email: { $regex: filterUsersDto.text, $options: 'i' } },
        { userName: { $regex: filterUsersDto.text, $options: 'i' } },
        { phone: { $regex: filterUsersDto.text, $options: 'i' } },
      ];
    }

    if (filterUsersDto.gender) {
      filters.gender = filterUsersDto.gender;
    }

    if (filterUsersDto.area) {
      filters.area = filterUsersDto.area;
    }

    if (filterUsersDto.isActive) {
      filters.isActive = filterUsersDto.isActive;
    }

    if (filterUsersDto.companyId) {
      filters.companies = {
        $in: [new Types.ObjectId(filterUsersDto.companyId)],
      };
    }

    return filters;
  }

  async getUsersToNotify(usersFilters: PositionScopeFilterDto): Promise<Types.ObjectId[]> {
    try {
      const positions = await this.getPositionsWithPermissionsByScopeFilter(usersFilters);

      const query: FilterQuery<UserDocument> = {
        companies: new Types.ObjectId(usersFilters.companyId),
        isActive: true,
        position: { $in: positions },
      };

      const users = await this.userModel
        .find(query)
        .select('_id') // Only get the IDs
        .lean();

      return users.map((user) => user._id);
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  async getPositionsWithPermissionsByScopeFilter(
    scopeFilterDto: PositionScopeFilterDto,
  ): Promise<Types.ObjectId[]> {
    try {
      const { positionScopeFilter, companyId, departmentId, areaId } = scopeFilterDto;

      const filters: FilterQuery<PositionDocument> = {
        companyId: new Types.ObjectId(companyId),
      };

      if (positionScopeFilter && positionScopeFilter.length > 0) {
        // First we get the IDs of the parents based on their names
        const parentNames = positionScopeFilter.map((scope) => scope.parentName);

        // We search for the parents by their names
        const parents = await this.parentsModel
          .find({
            name: { $in: parentNames },
          })
          .select('_id name')
          .lean();

        const parentIdMap = new Map();

        parents.forEach((parent) => {
          parentIdMap.set(parent.name, parent._id);
        });

        // If no parent is found, we return an empty array
        if (parentIdMap.size === 0) {
          return [];
        }

        // We construct the $or filter with the found IDs
        filters.$or = positionScopeFilter
          .map((scope) => {
            const parentId = parentIdMap.get(scope.parentName);

            if (!parentId) {
              // If no parent is found omit this filter
              return null;
            }

            // Create the base condition for parentScopes
            const parentScopeCondition = {
              parentScopes: {
                $elemMatch: {
                  parentId: parentId,
                  scope: scope.scope,
                  companyId: new Types.ObjectId(companyId),
                },
              },
            };

            // Add department or area filter to the main condition based on scope
            const condition: any = { ...parentScopeCondition };

            switch (scope.scope) {
              case ParentScope.DEPARTMENT:
                // Solo agregar departmentId si está presente en el DTO
                if (!departmentId) {
                  return null; // ← No incluir esta condición si no hay departmentId
                }
                condition.departmentId = new Types.ObjectId(departmentId);
                break;

              case ParentScope.AREA:
                // Solo agregar areaId si está presente en el DTO
                if (!areaId) {
                  return null; // ← No incluir esta condición si no hay areaId
                }
                condition.areaId = new Types.ObjectId(areaId);
                break;

              case ParentScope.ALL:
                // No additional filters needed for ALL scope
                break;

              default:
                // Handle other scopes if needed
                break;
            }

            return condition;
          })
          .filter(Boolean); // Filter nulls

        // If all filters were null (no valid parents found), return empty array
        if (filters.$or.length === 0) {
          return [];
        }
      } else {
        return [];
      }

      const positions = await this.positionModel.find(filters).select('_id').lean();

      return positions.map((position) => position._id);
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
}
