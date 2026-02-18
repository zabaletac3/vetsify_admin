import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import PaginationDto from '@shared/dtos/pagination.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { Parents, ParentsDocument } from '../../shared/schemas/parents.schema';
import { CreateParentsDto, UpdateParentsDto } from '../../shared/dtos/apps/parents.dtos';

import { AppsService } from './apps.service';

@Injectable()
export class ParentsService {
  constructor(
    @InjectModel(Parents.name) private parentsModel: Model<ParentsDocument>,
    private readonly appService: AppsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Creates a new parent
   * @param createParentsDto - The DTO containing the parent data
   * @returns The created parent
   * @throws HttpException if the parent creation fails
   */
  async create(createParentsDto: CreateParentsDto) {
    try {
      if (createParentsDto.app) {
        const app = await this.appService.findOne(createParentsDto.app.toString());

        createParentsDto.app = app._id;
      }

      const parent = new this.parentsModel(createParentsDto);

      const savedParent = await parent.save();

      this.eventEmitter.emit('parent.created', savedParent._id);

      return savedParent;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves all parents
   * @param pagination - The pagination options
   * @returns All parents
   * @throws HttpException if the retrieval fails
   */
  async findAll(pagination: PaginationDto) {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const [parents, total] = await Promise.all([
        this.parentsModel.find().populate('app').skip(skip).limit(limit).exec(),
        this.parentsModel.countDocuments({}),
      ]);

      return paginateDataUtil(parents, total, pagination);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a parent by its ID
   * @param id - The ID of the parent to retrieve
   * @returns The parent with the specified ID
   * @throws HttpException if the retrieval fails
   */
  async findOne(id: string) {
    try {
      const parent = await this.parentsModel.findById(id).populate('app');

      if (!parent) {
        throw new NotFoundException(`Parent with ID ${id} not found.`);
      }

      return parent;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves parents by their app ID
   * @param appId - The ID of the app to filter by
   * @returns All parents associated with the specified app
   * @throws HttpException if the retrieval fails
   */
  async findByApp(appId: string): Promise<Types.ObjectId[]> {
    try {
      return await this.parentsModel.distinct('_id', { app: appId }).lean().exec();
    } catch (error) {
      console.log(error);

      return [];
    }
  }

  /**
   * Updates a parent by its ID
   * @param id - The ID of the parent to update
   * @param updateParentsDto - The DTO containing the updated parent data
   * @returns The updated parent
   * @throws HttpException if the update fails
   */
  async update(id: string, updateParentsDto: UpdateParentsDto) {
    try {
      return this.parentsModel.findByIdAndUpdate(id, updateParentsDto, { new: true });
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes a parent by its ID
   * @param id - The ID of the parent to delete
   * @returns The deleted parent
   * @throws HttpException if the deletion fails
   */
  async remove(id: string) {
    try {
      return this.parentsModel.findByIdAndUpdate(id, { deletedAt: new Date() });
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
