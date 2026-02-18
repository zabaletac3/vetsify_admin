import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import PaginationDto from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';

import { Apps, AppsDocument } from '../../shared/schemas/apps.schema';
import { CreateAppstDto, UpdateAppsDto } from '../../shared/dtos/apps/app.dtos';

@Injectable()
export class AppsService {
  constructor(
    @InjectModel(Apps.name) private appsModel: Model<AppsDocument>,
    @InjectModel(Parents.name) private parentsModel: Model<ParentsDocument>,
  ) {}

  /**
   * Creates a new app
   * @param createAppsParentDto - The DTO containing the app data
   * @returns The created app
   * @throws HttpException if the app creation fails
   */
  async create(createAppsParentDto: CreateAppstDto) {
    try {
      const appsParent = new this.appsModel(createAppsParentDto);

      return appsParent.save();
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves all apps
   * @param pagination - The pagination options
   * @returns All apps
   * @throws HttpException if the retrieval fails
   */
  async findAll(pagination: PaginationDto) {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const [apps, total] = await Promise.all([
        this.appsModel.find().where({ deletedAt: null }).skip(skip).limit(limit).exec(),
        this.appsModel.countDocuments({ deletedAt: null }),
      ]);

      return paginateDataUtil(apps, total, pagination);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async existApps(appIds: string[]) {
    const apps = await this.appsModel
      .find({ _id: { $in: appIds } })
      .where({ deletedAt: null })
      .exec();

    // Especificar que app no existe
    const appsNotExists = appIds.filter(
      (appId) => !apps.some((app) => app._id.toString() === appId),
    );

    if (appsNotExists.length > 0) {
      throw new NotFoundException(`Apps with IDs ${appsNotExists.join(', ')} not found.`);
    }

    return true;
  }

  /**
   * Retrieves an app by its ID
   * @param id - The ID of the app to retrieve
   * @returns The app with the specified ID
   * @throws HttpException if the retrieval fails
   */
  async findOne(id: string) {
    try {
      const app = await this.appsModel
        .findById(id, { _id: 1, name: 1, description: 1, createdAt: 1, updatedAt: 1 })
        .where({ deletedAt: null })
        .exec();

      if (!app) {
        throw new NotFoundException(`App with ID ${id} not found.`);
      }

      const parents = await this.parentsModel
        .find({ app: id }, { _id: 1, name: 1 })
        .where({ deletedAt: null })
        .lean();

      return {
        ...app.toObject(),
        parents,
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates an app by its ID
   * @param id - The ID of the app to update
   * @param updateAppsParentDto - The DTO containing the updated app data
   * @returns The updated app
   * @throws HttpException if the update fails
   */
  async update(id: string, updateAppsParentDto: UpdateAppsDto) {
    try {
      const updated = await this.appsModel.findByIdAndUpdate(id, updateAppsParentDto, {
        new: true,
      });

      if (!updated) {
        throw new NotFoundException(`App with ID ${id} not found.`);
      }

      return updated;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes an app by its ID
   * @param id - The ID of the app to delete
   * @returns The deleted app
   * @throws HttpException if the deletion fails
   */
  async remove(id: string) {
    try {
      return await this.appsModel.findByIdAndUpdate(id, { deletedAt: new Date() });
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
