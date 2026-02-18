import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  CreateHierarchicalLevelDto,
  HandleArrayFieldDto,
  HierarchicalLevelPaginationDto,
  UpdateHierarchicalLevelDto,
} from '@shared/dtos/hierarchical-levels/hierarchical-levels.dto';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { SearchDto } from '@shared/dtos/search.dto';
import { ArrayFieldActionType, ArrayFieldType } from '@shared/enum/hierarchical-levels.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { HierarchicalLevel } from '@shared/schemas/hierarchical-level.schema';
import { FilterQuery, Model, PopulateOptions, Types } from 'mongoose';
import { Position } from '@shared/schemas/position.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { Area } from '@shared/schemas/area.schema';
import { User } from '@shared/schemas/user.schema';

@Injectable()
export class HierarchicalLevelsService {
  constructor(
    @InjectModel(HierarchicalLevel.name)
    private readonly levelModel: Model<HierarchicalLevel>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
  ) {}

  async create(companyId: string, dto: CreateHierarchicalLevelDto) {
    try {
      const company = await this.companyModel.findById(companyId);

      if (!company) throw new NotFoundException('COMPANY_NOT_FOUND');

      const exists = await this.levelModel.findOne({
        $or: [{ name: dto.name.trim() }, { order: dto.order }],
      });

      if (exists)
        throw new BadRequestException(
          `HIERARCHICAL_LEVEL_NAME_OR_ORDER_ALREADY_EXISTS: ${dto.name} or ${dto.order}`,
        );

      const created = new this.levelModel({ ...dto, companyId: company._id });

      return created.save();
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async findAll(
    companyId: string,
    searchDto: SearchDto,
  ): Promise<PaginationResponseDto<HierarchicalLevel>> {
    try {
      const { skip = 0, limit = 10, search } = searchDto;

      const query: FilterQuery<HierarchicalLevel> = {
        companyId: new Types.ObjectId(companyId),
        deletedAt: null,
      };

      if (search) {
        const regex = new RegExp(search.trim(), 'i');

        query.$or = [
          { name: { $regex: regex } },
          { description: { $regex: regex } },
          { competencies: { $in: [regex] } },
          { responsibilities: { $in: [regex] } },
        ];
      }

      const [levels, total] = await Promise.all([
        this.levelModel
          .find(query)
          .populate([
            {
              path: 'companyId',
              model: Company.name,
              select: '_id name description',
              options: { lean: true },
            },
            {
              path: 'positions',
              model: Position.name,
              select: '_id serial name description departmentId areaId',
              populate: [
                {
                  path: 'departmentId',
                  model: Department.name,
                  select: 'name _id',
                  options: { lean: true },
                },
                {
                  path: 'areaId',
                  model: Area.name,
                  select: 'name _id',
                  options: { lean: true },
                },
              ],
              options: { lean: true },
            },
          ])
          .sort({ order: 1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.levelModel.countDocuments(query),
      ]);

      return {
        items: levels,
        total,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async findOne(
    companyId: string,
    id: string,
    hierarchicalLevelPaginationDto?: HierarchicalLevelPaginationDto,
  ): Promise<HierarchicalLevel> {
    try {
      this.ensureValidId(id);

      const levelObjectId = new Types.ObjectId(id);
      const companyObjectId = new Types.ObjectId(companyId);

      const levelExists = await this.levelModel
        .findOne(
          {
            _id: levelObjectId,
            companyId: companyObjectId,
          },
          {
            positions: 1,
            users: 1,
          },
        )
        .lean();

      if (!levelExists) {
        throw new NotFoundException('HIERARCHICAL_LEVEL_NOT_FOUND');
      }

      const positionSearchFilter = this.buildPositionSearchFilter(
        hierarchicalLevelPaginationDto?.positionSearch,
      );

      const employeeSearchFilter = this.buildEmployeeSearchFilter(
        hierarchicalLevelPaginationDto?.employeeSearch,
      );

      const [totalPositions, totalUsers] = await Promise.all([
        this.countFilteredPositions(levelObjectId, positionSearchFilter),
        this.countFilteredEmployees(levelObjectId, employeeSearchFilter),
      ]);

      const positionsPopulateOptions: PopulateOptions = {
        path: 'positions',
        model: Position.name,
        select: '_id serial name description departmentId areaId',
        ...(positionSearchFilter && { match: positionSearchFilter }),
        populate: [
          {
            path: 'departmentId',
            model: Department.name,
            select: 'name _id',
            options: { lean: true },
          },
          {
            path: 'areaId',
            model: Area.name,
            select: 'name _id',
            options: { lean: true },
          },
        ],
        options: { lean: true },
      };

      const usersPopulateOptions: PopulateOptions = {
        path: 'users',
        model: User.name,
        select:
          '_id serial name lastName fullName email phone secondaryPhone documentNumber documentType',
        ...(employeeSearchFilter && { match: employeeSearchFilter }),
        options: { lean: true },
      };

      if (hierarchicalLevelPaginationDto) {
        if (hierarchicalLevelPaginationDto.positionsLimit !== undefined) {
          positionsPopulateOptions.options.limit = hierarchicalLevelPaginationDto.positionsLimit;
          positionsPopulateOptions.options.skip = hierarchicalLevelPaginationDto.positionsSkip || 0;
        }

        if (hierarchicalLevelPaginationDto.employeesLimit !== undefined) {
          usersPopulateOptions.options.limit = hierarchicalLevelPaginationDto.employeesLimit;
          usersPopulateOptions.options.skip = hierarchicalLevelPaginationDto.employeesSkip || 0;
        }
      }

      const level = await this.levelModel
        .findOne({ _id: levelObjectId, companyId: companyObjectId })
        .populate([
          {
            path: 'companyId',
            model: Company.name,
            select: '_id name description',
            options: { lean: true },
          },
          positionsPopulateOptions,
          usersPopulateOptions,
        ])
        .lean();

      if (hierarchicalLevelPaginationDto) {
        const response: HierarchicalLevel & {
          totalPositions: number;
          totalPositionsPage: number;
          totalEmployees: number;
          totalEmployeesPage: number;
        } = {
          ...level,
          totalPositions,
          totalPositionsPage: hierarchicalLevelPaginationDto.positionsLimit
            ? Math.ceil(totalPositions / hierarchicalLevelPaginationDto.positionsLimit)
            : 1,
          totalEmployees: totalUsers,
          totalEmployeesPage: hierarchicalLevelPaginationDto.employeesLimit
            ? Math.ceil(totalUsers / hierarchicalLevelPaginationDto.employeesLimit)
            : 1,
        };

        return response;
      }

      return level;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async updateBase(id: string, dto: UpdateHierarchicalLevelDto) {
    try {
      this.ensureValidId(id);

      const level = await this.levelModel.findById(id, { companyId: 1, _id: 1 }).lean();

      const allowedFields = ['name', 'description', 'type', 'order', 'isActive'];

      const updates = Object.entries(dto).reduce((acc, [key, val]) => {
        if (allowedFields.includes(key)) acc[key] = val;

        return acc;
      }, {});

      if (dto.isActive === true && level.isActive === true) {
        throw new BadRequestException('HIERARCHICAL_LEVEL_ALREADY_ACTIVE');
      }

      if (dto.isActive === false && level.isActive === false) {
        throw new BadRequestException('HIERARCHICAL_LEVEL_ALREADY_INACTIVE');
      }

      const updated = await this.levelModel.findByIdAndUpdate(id, updates, {
        new: true,
      });

      if (!updated) throw new NotFoundException('HIERARCHICAL_LEVEL_NOT_FOUND');

      return updated;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async handleArrayField(id: string, handleArrayFieldDto: HandleArrayFieldDto) {
    try {
      this.ensureValidId(id);

      const { action, field, items, itemToRemove, oldItem, newItem } = handleArrayFieldDto;

      // Validar que el campo sea válido
      this.ensureValidField(field);

      // Buscar el nivel jerárquico
      const level = await this.levelModel.findById(id);

      if (!level) {
        throw new NotFoundException(`HIERARCHICAL_LEVEL_NOT_FOUND: ${id}`);
      }

      // Realizar la operación según el tipo de acción
      switch (action) {
        case ArrayFieldActionType.ADD:
          return await this.handleAdd(level, field, items);

        case ArrayFieldActionType.REMOVE:
          return await this.handleRemove(level, field, itemToRemove);

        case ArrayFieldActionType.UPDATE:
          return await this.handleUpdate(level, field, oldItem, newItem);

        default:
          throw new BadRequestException(`INVALID_ACTION: ${action}`);
      }
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async handleAdd(
    level: any,
    field: ArrayFieldType,
    items: string[],
  ): Promise<HierarchicalLevel> {
    if (!items || items.length === 0) {
      throw new BadRequestException('ITEMS_REQUIRED_FOR_ADD_ACTION');
    }

    const validItems = items.filter((item) => item && item.trim().length > 0);

    if (validItems.length === 0) {
      throw new BadRequestException('ITEMS_CANNOT_BE_EMPTY');
    }

    const currentArray = level[field] || [];

    const uniqueItems = validItems.filter((item) => {
      const trimmedItem = item.trim();

      return !currentArray.some(
        (existingItem) => existingItem.toLowerCase() === trimmedItem.toLowerCase(),
      );
    });

    if (uniqueItems.length === 0) {
      throw new BadRequestException(`ALL_ITEMS_ALREADY_EXIST_IN_${field.toUpperCase()}`);
    }

    const updated = await this.levelModel.findByIdAndUpdate(
      level.id || level._id,
      {
        $addToSet: {
          [field]: { $each: uniqueItems.map((item) => item.trim()) },
        },
      },
      { new: true },
    );

    return updated;
  }

  private async handleRemove(
    level: any,
    field: ArrayFieldType,
    itemToRemove: string,
  ): Promise<HierarchicalLevel> {
    if (!itemToRemove || itemToRemove.trim().length === 0) {
      throw new BadRequestException('ITEM_TO_REMOVE_REQUIRED');
    }

    const currentArray = level[field] || [];

    if (currentArray.length === 0) {
      throw new BadRequestException(`${field.toUpperCase()}_ARRAY_IS_EMPTY`);
    }

    const itemExists = currentArray.some(
      (item) => item.toLowerCase() === itemToRemove.trim().toLowerCase(),
    );

    if (!itemExists) {
      throw new BadRequestException(`ITEM_NOT_FOUND_IN_${field.toUpperCase()}: ${itemToRemove}`);
    }

    const updated = await this.levelModel.findByIdAndUpdate(
      level.id || level._id,
      {
        $pull: {
          [field]: itemToRemove.trim(),
        },
      },
      { new: true },
    );

    return updated;
  }

  private async handleUpdate(
    level: any,
    field: ArrayFieldType,
    oldItem: string,
    newItem: string,
  ): Promise<HierarchicalLevel> {
    if (!oldItem || oldItem.trim().length === 0) {
      throw new BadRequestException('OLD_ITEM_REQUIRED_FOR_UPDATE');
    }

    if (!newItem || newItem.trim().length === 0) {
      throw new BadRequestException('NEW_ITEM_REQUIRED_FOR_UPDATE');
    }

    const currentArray = level[field] || [];

    if (currentArray.length === 0) {
      throw new BadRequestException(`${field.toUpperCase()}_ARRAY_IS_EMPTY`);
    }

    const oldItemIndex = currentArray.findIndex(
      (item) => item.toLowerCase() === oldItem.trim().toLowerCase(),
    );

    if (oldItemIndex === -1) {
      throw new BadRequestException(`OLD_ITEM_NOT_FOUND_IN_${field.toUpperCase()}: ${oldItem}`);
    }

    const newItemExists = currentArray.some(
      (item) => item.toLowerCase() === newItem.trim().toLowerCase(),
    );

    if (newItemExists) {
      throw new BadRequestException(
        `NEW_ITEM_ALREADY_EXISTS_IN_${field.toUpperCase()}: ${newItem}`,
      );
    }

    const updated = await this.levelModel.findByIdAndUpdate(
      level.id || level._id,
      {
        $set: {
          [`${field}.${oldItemIndex}`]: newItem.trim(),
        },
      },
      { new: true },
    );

    return updated;
  }

  async delete(id: string) {
    try {
      this.ensureValidId(id);
      const level = await this.levelModel.findById(id).lean();

      if (!level) throw new NotFoundException('HIERARCHICAL_LEVEL_NOT_FOUND');

      if (level.positions?.length || level.users?.length) {
        throw new BadRequestException('HIERARCHICAL_LEVEL_HAS_DEPENDENCIES: positions or users');
      }

      await this.levelModel.findByIdAndDelete(id);

      return { success: true };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private ensureValidId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('ID inválido.');
  }

  private ensureValidField(field: string) {
    const validFields = ['competencies', 'responsibilities', 'positions', 'employees'];

    if (!validFields.includes(field)) throw new BadRequestException(`FIELD_NOT_ALLOWED: ${field}`);
  }

  private buildPositionSearchFilter(search?: string): any {
    if (!search || search.trim() === '') {
      return null;
    }

    const searchRegex = new RegExp(search.trim(), 'i');

    return {
      $or: [
        { name: searchRegex },
        { description: searchRegex },
        { serial: searchRegex },
        { 'departmentId.name': searchRegex },
        { 'departmentId.description': searchRegex },
        { 'areaId.name': searchRegex },
        { 'areaId.description': searchRegex },
      ],
    };
  }

  private buildEmployeeSearchFilter(search?: string): any {
    if (!search || search.trim() === '') {
      return null;
    }

    const searchRegex = new RegExp(search.trim(), 'i');

    return {
      $or: [
        { name: searchRegex },
        { email: searchRegex },
        { fullName: searchRegex },
        { documentNumber: searchRegex },
        { documentType: searchRegex },
        { phone: searchRegex },
        { secondaryPhone: searchRegex },
        { serial: searchRegex },
      ],
    };
  }

  private async countFilteredPositions(levelId: Types.ObjectId, filter: any): Promise<number> {
    if (!filter) {
      const result = await this.levelModel.aggregate([
        { $match: { _id: levelId } },
        { $project: { count: { $size: { $ifNull: ['$positions', []] } } } },
      ]);

      return result[0]?.count || 0;
    }

    const result = await this.levelModel.aggregate([
      { $match: { _id: levelId } },
      {
        $lookup: {
          from: 'positions',
          localField: 'positions',
          foreignField: '_id',
          as: 'positionsData',
        },
      },
      {
        $project: {
          filteredPositions: {
            $filter: {
              input: '$positionsData',
              as: 'position',
              cond: {
                $or: filter.$or.map((condition) => {
                  const field = Object.keys(condition)[0];

                  return {
                    $regexMatch: {
                      input: `$$position.${field}`,
                      regex: condition[field].source,
                      options: 'i',
                    },
                  };
                }),
              },
            },
          },
        },
      },
      {
        $project: {
          count: { $size: '$filteredPositions' },
        },
      },
    ]);

    return result[0]?.count || 0;
  }

  private async countFilteredEmployees(levelId: Types.ObjectId, filter: any): Promise<number> {
    if (!filter) {
      const result = await this.levelModel.aggregate([
        { $match: { _id: levelId } },
        { $project: { count: { $size: { $ifNull: ['$users', []] } } } },
      ]);

      return result[0]?.count || 0;
    }

    const result = await this.levelModel.aggregate([
      { $match: { _id: levelId } },
      {
        $lookup: {
          from: 'users',
          localField: 'users',
          foreignField: '_id',
          as: 'usersData',
        },
      },
      {
        $project: {
          filteredUsers: {
            $filter: {
              input: '$usersData',
              as: 'user',
              cond: {
                $or: filter.$or.map((condition) => {
                  const field = Object.keys(condition)[0];

                  return {
                    $regexMatch: {
                      input: `$$user.${field}`,
                      regex: condition[field].source,
                      options: 'i',
                    },
                  };
                }),
              },
            },
          },
        },
      },
      {
        $project: {
          count: { $size: '$filteredUsers' },
        },
      },
    ]);

    return result[0]?.count || 0;
  }
}
