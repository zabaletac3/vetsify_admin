import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Permission, PermissionDocument } from '@shared/schemas/permission.schema';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import { FilterQuery, isValidObjectId, Model, Types, UpdateQuery } from 'mongoose';
import CreatePositionDto from '@shared/dtos/companies/create-position.dto';
import { Department, DepartmentDocument } from '@shared/schemas/deparment.schema';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import UpdatePositionDto, {
  AddOrRemoveFunctionDto,
  FunctionActionType,
} from '@shared/dtos/companies/update-position.dto';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Apps } from '@shared/schemas/apps.schema';
import { SearchDto } from '@shared/dtos/search.dto';
import { Area, AreaDocument } from '@shared/schemas/area.schema';
import AddOrRemoveParentScopeDto from '@shared/dtos/companies/add-or-remove-parent-scope.dto';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { PositionFilterDto } from '@shared/dtos/position-filter.dto';
import {
  HierarchicalLevel,
  HierarchicalLevelDocument,
} from '@shared/schemas/hierarchical-level.schema';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { AppsService } from '../apps/apps.service';

import { POSITION_MESSAGES } from './message-keys';

@Injectable()
export class PositionsService {
  private readonly logger = new Logger(PositionsService.name);

  constructor(
    @InjectModel(Position.name) private positionModel: Model<PositionDocument>,
    @InjectModel(Department.name) private departmentModel: Model<DepartmentDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(Area.name) private areaModel: Model<AreaDocument>,
    @InjectModel(Parents.name) private parentsModel: Model<ParentsDocument>,
    @InjectModel(Permission.name) private permissionModel: Model<PermissionDocument>,
    @InjectModel(HierarchicalLevel.name)
    private hierarchicalLevelModel: Model<HierarchicalLevelDocument>,
    private readonly appsService: AppsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Create a new position
   * @param createPositionDto - The position data to create
   * @returns Promise containing the created position
   * @throws HttpException if creation fails
   */
  async createPosition(
    companyId: string,
    createPositionDto: CreatePositionDto,
  ): Promise<PositionDocument> {
    try {
      if (!companyId) {
        throw new HttpException('COMPANY_ID_REQUIRED', HttpStatus.BAD_REQUEST);
      }

      await this.validateRelatedEntities(companyId, createPositionDto);

      const newPosition = new this.positionModel({
        ...createPositionDto,
        companyId: new Types.ObjectId(companyId),
      });

      await newPosition.save();

      this.eventEmitter.emit('position.created', newPosition._id.toString());

      return newPosition;
    } catch (error) {
      console.log(error);
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all positions
   * @param companyId - The company id to find
   * @param pagination - The pagination options
   * @returns Promise containing array of positions
   * @throws HttpException if query fails
   */
  async findAllPositionsByCompanyId(
    companyId: string,
    searchAndPaginationDto: SearchDto,
    positionFilterDto: PositionFilterDto,
  ): Promise<PaginationResponseDto<PositionDocument>> {
    try {
      if (!companyId) {
        throw new HttpException('COMPANY_ID_REQUIRED', HttpStatus.BAD_REQUEST);
      }

      if (!isValidObjectId(companyId)) {
        throw new HttpException('COMPANY_ID_INVALID', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10, search } = searchAndPaginationDto;

      const filter: FilterQuery<PositionDocument> = {
        deletedAt: null,
        companyId: new Types.ObjectId(companyId),
      };

      if (search) {
        const regex = new RegExp(search.trim(), 'i');

        filter.$or = [{ name: { $regex: regex } }, { description: { $regex: regex } }];
      }

      if (positionFilterDto.departmentId) {
        filter.departmentId = new Types.ObjectId(positionFilterDto.departmentId);
      }

      if (positionFilterDto.areaId) {
        filter.areaId = new Types.ObjectId(positionFilterDto.areaId);
      }

      if (positionFilterDto.isActive) {
        filter.isActive = positionFilterDto.isActive;
      }

      console.log('FILTER', filter);

      const [positions, total] = await Promise.all([
        this.positionModel
          .find(filter)
          .populate([
            {
              path: 'companyId',
              model: Company.name,
              select: '_id name description email phone nit city address',
              options: { lean: true },
            },
            {
              path: 'departmentId',
              model: Department.name,
              select: '_id name description',
              options: { lean: true },
            },
            {
              path: 'reportsTo',
              model: Position.name,
              select: '_id name description',
              options: { lean: true },
            },
            {
              path: 'areaId',
              model: Area.name,
              select: '_id name description',
              options: { lean: true },
            },
            {
              path: 'permissions',
              model: Permission.name,
              select: '_id parentId',
              populate: {
                path: 'parentId',
                model: Parents.name,
                select: '_id name',
                options: { lean: true },
              },
              options: { lean: true },
            },
            {
              path: 'apps',
              model: Apps.name,
              select: '_id name description',
              options: { lean: true },
            },
            {
              path: 'hierarchicalLevelId',
              model: HierarchicalLevel.name,
              select:
                '_id name description type order isActive competencies responsibilities positions users',
              options: { lean: true },
            },
          ])
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.positionModel.countDocuments(filter),
      ]);

      return paginateDataUtil(positions, total, searchAndPaginationDto);
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a position by id
   * @param positionId - The position id to find
   * @returns Promise containing the found position
   * @throws HttpException if query fails
   */
  async findPositionById(positionId: string): Promise<PositionDocument | null> {
    try {
      const position = await this.positionModel
        .findById(positionId)
        .populate([
          {
            path: 'companyId',
            model: Company.name,
            select: '_id name description email phone nit city address parents',
            options: { lean: true },
          },
          {
            path: 'departmentId',
            model: Department.name,
            select: '_id name description',
            options: { lean: true },
          },
          {
            path: 'reportsTo',
            model: Position.name,
            select: '_id name description',
            options: { lean: true },
          },
          {
            path: 'areaId',
            model: Area.name,
            select: '_id name description',
            options: { lean: true },
          },
          {
            path: 'permissions',
            model: Permission.name,
            select: '_id parentId',
            populate: {
              path: 'parentId',
              model: Parents.name,
              select: '_id name',
              options: { lean: true },
            },
            options: { lean: true },
          },
          {
            path: 'apps',
            model: Apps.name,
            select: '_id name description',
            options: { lean: true },
          },
          {
            path: 'hierarchicalLevelId',
            model: HierarchicalLevel.name,
            select:
              '_id name description type order isActive competencies responsibilities positions users',
            options: { lean: true },
          },
        ])
        .lean();

      if (!position) {
        throw new HttpException(POSITION_MESSAGES.POSITION_NOT_FOUND, HttpStatus.NOT_FOUND);
      }

      return position;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a position
   * @param positionId - The position id to update
   * @param updatePositionDto - The position data to update
   * @returns Promise containing the updated position
   * @throws HttpException if update fails
   */
  async updatePosition(
    positionId: string,
    updatePositionDto: UpdatePositionDto,
  ): Promise<PositionDocument | null> {
    try {
      console.log('Update Position', updatePositionDto);

      const {
        addApps,
        removeApps,
        departmentId,
        handleFunction,
        areaId,
        hierarchicalLevelId,
        ...rest
      } = updatePositionDto;

      if (updatePositionDto.addApps && updatePositionDto.removeApps) {
        throw new HttpException(
          POSITION_MESSAGES.CANNOT_ADD_AND_REMOVE_APPS,
          HttpStatus.BAD_REQUEST,
        );
      }

      const position = await this.positionModel.findById(positionId).where({ deletedAt: null });

      if (!position) {
        throw new HttpException(POSITION_MESSAGES.POSITION_NOT_FOUND, HttpStatus.NOT_FOUND);
      }

      if (departmentId && areaId) {
        throw new HttpException(
          'CANNOT_CHANGE_DEPARTMENT_AND_AREA_AT_THE_SAME_TIME',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (addApps?.length) {
        await this.appsService.existApps(addApps);

        const alreadyExists = addApps.filter((app) =>
          position.apps.includes(new Types.ObjectId(app)),
        );

        if (alreadyExists.length) {
          throw new HttpException(
            `${POSITION_MESSAGES.APP_ALREADY_EXISTS_IN_POSITION} ${alreadyExists.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const app = await this.companyModel.exists({
          _id: position.companyId,
          apps: { $in: addApps },
        });

        if (!app) {
          throw new HttpException(
            `${POSITION_MESSAGES.APP_DOES_NOT_BELONG_TO_COMPANY} ${addApps.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      if (removeApps?.length) {
        await this.appsService.existApps(removeApps);

        const notInPosition = removeApps.filter(
          (app) => !position.apps.includes(new Types.ObjectId(app)),
        );

        if (notInPosition.length) {
          throw new HttpException(
            `${POSITION_MESSAGES.APP_NOT_EXISTS_IN_POSITION} ${notInPosition.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      const filterToUpdate: UpdateQuery<PositionDocument> = { ...rest };

      if (handleFunction) {
        await this.handleFunctionOperation(positionId, handleFunction, filterToUpdate);
      }

      if (addApps?.length) {
        filterToUpdate.$push = { apps: { $each: addApps.map((app) => new Types.ObjectId(app)) } };
      }

      if (removeApps?.length) {
        filterToUpdate.$pull = { apps: { $in: removeApps.map((app) => new Types.ObjectId(app)) } };
      }

      if (departmentId) {
        await this.handleDepartmentChange(position, departmentId, filterToUpdate);
      }

      if (areaId) {
        await this.handleAreaChange(position, areaId, filterToUpdate);
      }

      if (hierarchicalLevelId) {
        await this.handleHierarchicalLevelChange(position, hierarchicalLevelId, filterToUpdate);
      }

      console.log('filterToUpdate', filterToUpdate);

      const updated = await this.positionModel.findByIdAndUpdate(positionId, filterToUpdate, {
        new: true,
      });

      return updated;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft delete a position
   * @param positionId - The position id to delete
   * @returns Promise containing the deleted position
   * @throws HttpException if deletion fails
   */
  async deletePosition(positionId: string): Promise<void | string> {
    try {
      const deletedPosition = await this.positionModel.findByIdAndUpdate(
        positionId,
        { deletedAt: new Date(), isActive: false },
        { new: true },
      );

      if (!deletedPosition) {
        throw new HttpException(POSITION_MESSAGES.POSITION_NOT_FOUND, HttpStatus.NOT_FOUND);
      }

      await this.departmentModel.updateOne(
        { _id: deletedPosition.departmentId },
        { $pull: { positions: positionId } },
      );

      return 'Position deleted successfully';
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async addOrRemoveParentScope(
    positionId: string,
    addOrRemoveParentScopeDto: AddOrRemoveParentScopeDto,
  ) {
    try {
      const { parentId, scope, action } = addOrRemoveParentScopeDto;

      // Validar existencia de la posición
      const position = await this.positionModel.findById(positionId);

      if (!position) {
        throw new HttpException(POSITION_MESSAGES.POSITION_NOT_FOUND, HttpStatus.NOT_FOUND);
      }

      // Validar existencia del parent
      const parent = await this.parentsModel.findById(parentId);

      if (!parent) {
        throw new HttpException(POSITION_MESSAGES.PARENT_NOT_FOUND, HttpStatus.NOT_FOUND);
      }

      if (action === AddOrRemoveQuery.ADD) {
        // Verificar si el parent ya existe en los parentScopes
        const existingParentScope = position.parentScopes?.find(
          (ps) => ps.parentId.toString() === parentId,
        );

        if (existingParentScope) {
          // Si el parent ya existe, actualizar solo el scope
          await this.positionModel.updateOne(
            {
              _id: positionId,
              'parentScopes.parentId': new Types.ObjectId(parentId),
            },
            {
              $set: {
                'parentScopes.$.scope': scope,
              },
            },
          );
        } else {
          // Si el parent no existe, agregarlo
          await this.positionModel.updateOne(
            { _id: positionId },
            {
              $addToSet: {
                parentScopes: {
                  parentId: new Types.ObjectId(parentId),
                  companyId: position.companyId,
                  scope,
                },
              },
            },
          );
        }
      } else if (action === AddOrRemoveQuery.REMOVE) {
        await this.positionModel.updateOne(
          { _id: positionId },
          {
            $pull: {
              parentScopes: {
                parentId: new Types.ObjectId(parentId),
              },
            },
          },
        );

        const permissions = await this.permissionModel.find({
          parentId: new Types.ObjectId(parentId),
          companyId: position.companyId,
        });

        await this.positionModel.updateOne(
          { _id: positionId },
          { $pull: { permissions: { $in: permissions.map((p) => p._id) } } },
        );
      } else {
        throw new HttpException(POSITION_MESSAGES.UNEXPECTED_ERROR, HttpStatus.BAD_REQUEST);
      }

      return position;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async handleDepartmentChange(
    position: PositionDocument,
    newDepartmentId: string,
    filterToUpdate: UpdateQuery<PositionDocument>,
  ): Promise<void> {
    if (position.departmentId.toString() === newDepartmentId) {
      throw new HttpException(
        `DEPARTMENT_ALREADY_ASSIGNED: ${newDepartmentId}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const department = await this.departmentModel
      .findById(newDepartmentId, {
        _id: 1,
        companyId: 1,
      })
      .lean();

    if (!department) {
      throw new HttpException(`DEPARTMENT_NOT_FOUND: ${newDepartmentId}`, HttpStatus.NOT_FOUND);
    }

    if (department.companyId.toString() !== position.companyId.toString()) {
      throw new HttpException(
        `DEPARTMENT_DOES_NOT_BELONG_TO_COMPANY: ${newDepartmentId}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!filterToUpdate.$set) {
      filterToUpdate.$set = {};
    }

    filterToUpdate.$set.departmentId = department._id;
  }

  private async handleAreaChange(
    position: PositionDocument,
    newAreaId: string,
    filterToUpdate: UpdateQuery<PositionDocument>,
  ): Promise<void> {
    if (position.areaId?.toString() === newAreaId) {
      throw new HttpException(`AREA_ALREADY_ASSIGNED: ${newAreaId}`, HttpStatus.BAD_REQUEST);
    }

    const area = await this.areaModel
      .findById(newAreaId, {
        _id: 1,
        companyId: 1,
        departmentId: 1,
      })
      .lean();

    if (!area) {
      throw new HttpException(`AREA_NOT_FOUND: ${newAreaId}`, HttpStatus.NOT_FOUND);
    }

    if (area.departmentId.toString() !== position.departmentId.toString()) {
      throw new HttpException(
        `AREA_DOES_NOT_BELONG_TO_DEPARTMENT: ${newAreaId}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (area.companyId.toString() !== position.companyId.toString()) {
      throw new HttpException(
        `AREA_DOES_NOT_BELONG_TO_COMPANY: ${newAreaId}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!filterToUpdate.$set) {
      filterToUpdate.$set = {};
    }

    filterToUpdate.$set.areaId = area._id;
  }

  private async validateRelatedEntities(
    companyId: string,
    createPositionDto: CreatePositionDto,
  ): Promise<void> {
    try {
      const { departmentId, areaId, reportsTo, hierarchicalLevelId, supervisedPositions } =
        createPositionDto;
      const [
        company,
        department,
        area,
        reportsToPosition,
        hierarchicalLevel,
        supervisedPositionsPositions,
      ] = await Promise.all([
        this.companyModel.findById(companyId.toString()).where({ deletedAt: null }).lean(),
        this.departmentModel.findById(departmentId, { _id: 1, companyId: 1 }).lean(),
        this.areaModel.findById(areaId, { _id: 1, companyId: 1 }).lean(),
        reportsTo
          ? this.positionModel.findById(reportsTo, { _id: 1, companyId: 1 }).lean()
          : Promise.resolve(null),
        this.hierarchicalLevelModel.findById(hierarchicalLevelId, { _id: 1, companyId: 1 }).lean(),
        supervisedPositions?.length
          ? this.positionModel
              .find(
                { _id: { $in: supervisedPositions.map((sp) => new Types.ObjectId(sp)) } },
                { _id: 1, companyId: 1 },
              )
              .lean()
          : Promise.resolve(null),
      ]);

      if (!company) {
        throw new HttpException(`COMPANY_NOT_FOUND: ${companyId.toString()}`, HttpStatus.NOT_FOUND);
      }

      if (!department) {
        throw new HttpException(
          `DEPARTMENT_NOT_FOUND: ${departmentId.toString()}`,
          HttpStatus.NOT_FOUND,
        );
      }

      if (department.companyId.toString() !== companyId.toString()) {
        console.log({
          departmentCompanyId: department.companyId.toString(),
          companyId: companyId.toString(),
        });
        throw new HttpException(
          `DEPARTMENT_DOES_NOT_BELONG_TO_COMPANY: ${departmentId.toString()}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (areaId) {
        if (!area) {
          throw new HttpException(`AREA_NOT_FOUND: ${areaId.toString()}`, HttpStatus.NOT_FOUND);
        }
      }

      if (area.companyId.toString() !== companyId.toString()) {
        throw new HttpException(
          `AREA_DOES_NOT_BELONG_TO_COMPANY: ${areaId.toString()}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (reportsTo && !reportsToPosition) {
        throw new HttpException(
          `REPORTS_TO_NOT_FOUND: ${reportsTo.toString()}`,
          HttpStatus.NOT_FOUND,
        );
      }

      if (reportsTo && reportsToPosition) {
        if (reportsToPosition.companyId.toString() !== companyId.toString()) {
          throw new HttpException(
            `REPORTS_TO_DOES_NOT_BELONG_TO_COMPANY: ${reportsTo.toString()}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      if (hierarchicalLevelId) {
        if (!hierarchicalLevel) {
          throw new HttpException(
            `HIERARCHICAL_LEVEL_NOT_FOUND: ${hierarchicalLevelId.toString()}`,
            HttpStatus.NOT_FOUND,
          );
        }

        if (hierarchicalLevel.companyId.toString() !== companyId.toString()) {
          throw new HttpException(
            `HIERARCHICAL_LEVEL_DOES_NOT_BELONG_TO_COMPANY: ${hierarchicalLevelId.toString()}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      if (supervisedPositions) {
        if (!supervisedPositionsPositions) {
          throw new HttpException(
            `SUPERVISED_POSITIONS_NOT_FOUND: ${supervisedPositions.map((sp) => sp.toString()).join(', ')}`,
            HttpStatus.NOT_FOUND,
          );
        }

        if (
          supervisedPositionsPositions?.length &&
          supervisedPositionsPositions?.some(
            (sp) => sp?.companyId?.toString() !== companyId.toString(),
          )
        ) {
          throw new HttpException(
            `SUPERVISED_POSITIONS_DOES_NOT_BELONG_TO_COMPANY: ${supervisedPositions.map((sp) => sp.toString()).join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async handleFunctionOperation(
    positionId: string,
    functionOperation: AddOrRemoveFunctionDto,
    updateOperation: UpdateQuery<PositionDocument>,
  ): Promise<void> {
    try {
      const { action, function: functionData, functionId } = functionOperation;

      if (action === FunctionActionType.ADD) {
        // Validar que se proporcionó la función
        if (!functionData) {
          throw new HttpException('FUNCTION_DATA_REQUIRED_FOR_ADD', HttpStatus.BAD_REQUEST);
        }

        // Validar campos de la función
        if (!functionData.description || !functionData.frequency) {
          throw new HttpException(
            'FUNCTION_DESCRIPTION_AND_FREQUENCY_REQUIRED',
            HttpStatus.BAD_REQUEST,
          );
        }

        // Agregar nueva función al array (MongoDB genera el _id automáticamente)
        updateOperation.$push = {
          ...updateOperation.$push,
          functions: functionData,
        };
      } else if (action === FunctionActionType.REMOVE) {
        // Validar que se proporcionó el ID
        if (!functionId) {
          throw new HttpException('FUNCTION_ID_REQUIRED_FOR_REMOVE', HttpStatus.BAD_REQUEST);
        }

        // Validar que la función existe en la posición
        const position = await this.positionModel
          .findById(positionId, { functions: 1 })
          .where({ deletedAt: null })
          .lean();

        if (!position) {
          throw new HttpException(POSITION_MESSAGES.POSITION_NOT_FOUND, HttpStatus.NOT_FOUND);
        }

        if (!position.functions || position.functions.length === 0) {
          throw new HttpException('POSITION_HAS_NO_FUNCTIONS', HttpStatus.BAD_REQUEST);
        }

        const functionExists = position.functions.some(
          (func) => func?._id?.toString() === functionId.toString(),
        );

        if (!functionExists) {
          throw new HttpException(`FUNCTION_NOT_FOUND: ${functionId}`, HttpStatus.NOT_FOUND);
        }

        // Remover función por ID usando $pull
        updateOperation.$pull = {
          ...updateOperation.$pull,
          functions: { _id: new Types.ObjectId(functionId) },
        };
      } else if (action === FunctionActionType.UPDATE) {
        // Validar que se proporcionó el ID y la función
        if (!functionId) {
          throw new HttpException('FUNCTION_ID_REQUIRED_FOR_UPDATE', HttpStatus.BAD_REQUEST);
        }

        if (!functionData) {
          throw new HttpException('FUNCTION_DATA_REQUIRED_FOR_UPDATE', HttpStatus.BAD_REQUEST);
        }

        // Validar campos de la función
        if (!functionData.description || !functionData.frequency) {
          throw new HttpException(
            'FUNCTION_DESCRIPTION_AND_FREQUENCY_REQUIRED',
            HttpStatus.BAD_REQUEST,
          );
        }

        // Obtener la posición para verificar que la función existe
        const position = await this.positionModel
          .findById(positionId, { functions: 1 })
          .where({ deletedAt: null })
          .lean();

        if (!position) {
          throw new HttpException(POSITION_MESSAGES.POSITION_NOT_FOUND, HttpStatus.NOT_FOUND);
        }

        if (!position.functions || position.functions.length === 0) {
          throw new HttpException('POSITION_HAS_NO_FUNCTIONS', HttpStatus.BAD_REQUEST);
        }

        // Encontrar el índice de la función por ID
        const functionIndex = position.functions.findIndex(
          (func) => func._id?.toString() === functionId.toString(),
        );

        if (functionIndex === -1) {
          throw new HttpException(`FUNCTION_NOT_FOUND: ${functionId}`, HttpStatus.NOT_FOUND);
        }

        // Actualizar función específica usando notación de punto con el índice encontrado
        updateOperation.$set = {
          ...updateOperation.$set,
          [`functions.${functionIndex}.description`]: functionData.description,
          [`functions.${functionIndex}.frequency`]: functionData.frequency,
        };
      }
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async handleHierarchicalLevelChange(
    position: PositionDocument,
    newHierarchicalLevelId: string,
    filterToUpdate: UpdateQuery<PositionDocument>,
  ): Promise<void> {
    try {
      console.log({
        position,
        newHierarchicalLevelId,
        filterToUpdate,
      });

      if (position.hierarchicalLevelId?.toString() === newHierarchicalLevelId) {
        throw new HttpException(
          `HIERARCHICAL_LEVEL_ALREADY_ASSIGNED: ${newHierarchicalLevelId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      const hierarchicalLevel = await this.hierarchicalLevelModel
        .findById(newHierarchicalLevelId, { _id: 1, companyId: 1 })
        .lean();

      console.log({
        hierarchicalLevel,
      });

      if (!hierarchicalLevel) {
        throw new HttpException(
          `HIERARCHICAL_LEVEL_NOT_FOUND: ${newHierarchicalLevelId}`,
          HttpStatus.NOT_FOUND,
        );
      }

      if (hierarchicalLevel.companyId.toString() !== position.companyId.toString()) {
        throw new HttpException(
          `HIERARCHICAL_LEVEL_DOES_NOT_BELONG_TO_COMPANY: ${newHierarchicalLevelId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (!filterToUpdate.$set) {
        filterToUpdate.$set = {};
      }

      filterToUpdate.$set.hierarchicalLevelId = hierarchicalLevel._id;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
