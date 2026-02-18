import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClinicalFormat, ClinicalFormatDocument } from '@shared/schemas/clinical-format.schema';
import { CreateClinicalFormatDto } from '@shared/dtos/clinical-formats/create-clinical-format.dto';
import { UpdateClinicalFormatDto } from '@shared/dtos/clinical-formats/update-clinical-format.dto';
import {
  FilterClinicalFormatDto,
  FilterClinicalFormatResponseDto,
} from '@shared/dtos/clinical-formats/filter-clinical-format.dto';
import PaginationDto from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { ChangeType } from '@shared/enum/clinical-format.enum';
import { CreateClinicalFormatResponseDto } from '@shared/dtos/clinical-formats/create-clinical-format-response.dto';
import {
  ClinicalFormatResponse,
  ClinicalFormatResponseDocument,
} from '@shared/schemas/clinical-format-response.schema';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';

@Injectable()
export class ClinicalFormatsService {
  private readonly logger = new Logger(ClinicalFormatsService.name);

  constructor(
    @InjectModel(ClinicalFormat.name)
    private readonly clinicalFormatModel: Model<ClinicalFormatDocument>,
    @InjectModel(ClinicalFormatResponse.name)
    private readonly clinicalFormatResponseModel: Model<ClinicalFormatResponseDocument>,
  ) {}

  /**
   * Creates a new clinical format
   */
  async create(
    createClinicalFormatDto: CreateClinicalFormatDto,
    userId: string,
  ): Promise<ClinicalFormatDocument> {
    try {
      // Check if code already exists
      const existingFormat = await this.clinicalFormatModel.findOne({
        code: createClinicalFormatDto.code,
        deletedAt: null,
      });

      if (existingFormat) {
        throw new HttpException('Format code already exists', HttpStatus.BAD_REQUEST);
      }

      // Create new format
      const format = new this.clinicalFormatModel({
        ...createClinicalFormatDto,
        createdBy: new Types.ObjectId(userId),
        changes: [
          {
            changedAt: new Date(),
            changedBy: userId,
            changedByName: 'System', // This should be populated from user service
            changeType: ChangeType.CREATED,
            description: 'Format created',
            newVersion: 1,
          },
        ],
      });

      return await format.save();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Creates a new clinical format response
   */
  async createResponse(
    createClinicalFormatResponseDto: CreateClinicalFormatResponseDto,
  ): Promise<ClinicalFormatResponse> {
    try {
      // Create new format response
      const format = new this.clinicalFormatResponseModel({
        ...createClinicalFormatResponseDto,
      });

      return await format.save();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds all clinical formats with pagination and filters
   */
  async findAll(
    paginationDto: PaginationDto,
    filterDto?: FilterClinicalFormatDto,
  ): Promise<PaginationResponseDto<ClinicalFormatDocument>> {
    try {
      const { skip = 0, limit = 10 } = paginationDto;
      const filters = this.buildFilters(filterDto);

      const [formats, total] = await Promise.all([
        this.clinicalFormatModel
          .find({ deletedAt: null, ...filters })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.clinicalFormatModel.countDocuments({
          deletedAt: null,
          ...filters,
        }),
      ]);

      return paginateDataUtil(formats, total, paginationDto);
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds all clinical format responses with pagination and filters
   */
  async findAllResponses(
    paginationDto: PaginationDto,
    filterDto?: FilterClinicalFormatResponseDto,
  ): Promise<PaginationResponseDto<ClinicalFormatResponseDocument>> {
    try {
      const { skip = 0, limit = 10 } = paginationDto;
      const filters = this.buildFiltersResponse(filterDto);

      const [responses, total] = await Promise.all([
        this.clinicalFormatResponseModel
          .find({ deletedAt: null, ...filters })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.clinicalFormatResponseModel.countDocuments({
          deletedAt: null,
          ...filters,
        }),
      ]);

      return paginateDataUtil(responses, total, paginationDto);
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a clinical format by ID
   */
  async findOne(id: string): Promise<ClinicalFormatDocument> {
    try {
      const format = await this.clinicalFormatModel.findOne({
        _id: id,
        deletedAt: null,
      });

      if (!format) {
        throw new HttpException('Clinical format not found', HttpStatus.NOT_FOUND);
      }

      return format;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a clinical format response by ID
   */
  async findOneResponse(id: string): Promise<ClinicalFormatResponseDocument> {
    try {
      const response = await this.clinicalFormatResponseModel.findOne({
        _id: id,
      });

      if (!response) {
        throw new HttpException('Clinical format response not found', HttpStatus.NOT_FOUND);
      }

      return response;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a clinical format by code
   */
  async findByCode(code: string): Promise<ClinicalFormatDocument> {
    try {
      const format = await this.clinicalFormatModel.findOne({
        code,
        deletedAt: null,
      });

      if (!format) {
        throw new HttpException('Clinical format not found', HttpStatus.NOT_FOUND);
      }

      return format;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates a clinical format
   */
  async update(
    id: string,
    updateClinicalFormatDto: UpdateClinicalFormatDto,
    userId: string,
  ): Promise<ClinicalFormatDocument> {
    try {
      const format = await this.findOne(id);

      // Check if code is being changed and if it already exists
      if (updateClinicalFormatDto.code && updateClinicalFormatDto.code !== format.code) {
        const existingFormat = await this.clinicalFormatModel.findOne({
          code: updateClinicalFormatDto.code,
          _id: { $ne: id },
          deletedAt: null,
        });

        if (existingFormat) {
          throw new HttpException('Format code already exists', HttpStatus.BAD_REQUEST);
        }
      }

      // Add change to history
      const change = {
        changedAt: new Date(),
        changedBy: userId,
        changedByName: 'System', // This should be populated from user service
        changeType: ChangeType.UPDATED,
        description: 'Format updated',
        previousVersion: format.version,
        changes: updateClinicalFormatDto,
      };

      const updatedFormat = await this.clinicalFormatModel.findByIdAndUpdate(
        id,
        {
          ...updateClinicalFormatDto,
          updatedBy: new Types.ObjectId(userId),
          $push: { changes: change },
        },
        { new: true },
      );

      if (!updatedFormat) {
        throw new HttpException('Clinical format not found', HttpStatus.NOT_FOUND);
      }

      return updatedFormat;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft deletes a clinical format
   */
  async remove(id: string, userId: string): Promise<ClinicalFormatDocument> {
    try {
      const format = await this.findOne(id);

      const change = {
        changedAt: new Date(),
        changedBy: userId,
        changedByName: 'System', // This should be populated from user service
        changeType: ChangeType.DEPRECATED,
        description: 'Format deleted',
      };

      const deletedFormat = await this.clinicalFormatModel.findByIdAndUpdate(
        id,
        {
          deletedAt: new Date(),
          updatedBy: new Types.ObjectId(userId),
          $push: { changes: change },
        },
        { new: true },
      );

      if (!deletedFormat) {
        throw new HttpException('Clinical format not found', HttpStatus.NOT_FOUND);
      }

      return deletedFormat;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Activates a clinical format
   */
  async activate(id: string, userId: string): Promise<ClinicalFormatDocument> {
    try {
      const format = await this.findOne(id);

      const change = {
        changedAt: new Date(),
        changedBy: userId,
        changedByName: 'System', // This should be populated from user service
        changeType: ChangeType.ACTIVATED,
        description: 'Format activated',
      };

      const activatedFormat = await this.clinicalFormatModel.findByIdAndUpdate(
        id,
        {
          isActive: true,
          status: 'ACTIVE',
          updatedBy: new Types.ObjectId(userId),
          $push: { changes: change },
        },
        { new: true },
      );

      if (!activatedFormat) {
        throw new HttpException('Clinical format not found', HttpStatus.NOT_FOUND);
      }

      return activatedFormat;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deactivates a clinical format
   */
  async deactivate(id: string, userId: string): Promise<ClinicalFormatDocument> {
    try {
      const format = await this.findOne(id);

      const change = {
        changedAt: new Date(),
        changedBy: userId,
        changedByName: 'System', // This should be populated from user service
        changeType: ChangeType.DEACTIVATED,
        description: 'Format deactivated',
      };

      const deactivatedFormat = await this.clinicalFormatModel.findByIdAndUpdate(
        id,
        {
          isActive: false,
          status: 'INACTIVE',
          updatedBy: new Types.ObjectId(userId),
          $push: { changes: change },
        },
        { new: true },
      );

      if (!deactivatedFormat) {
        throw new HttpException('Clinical format not found', HttpStatus.NOT_FOUND);
      }

      return deactivatedFormat;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Creates a new version of a clinical format
   */
  async createVersion(
    id: string,
    createClinicalFormatDto: CreateClinicalFormatDto,
    userId: string,
  ): Promise<ClinicalFormatDocument> {
    try {
      const originalFormat = await this.findOne(id);

      // Get the next version number
      const latestVersion = await this.clinicalFormatModel
        .findOne({ code: originalFormat.code })
        .sort({ version: -1 })
        .select('version');

      const nextVersion = latestVersion ? latestVersion.version + 1 : 1;

      // Create new version
      const newVersion = new this.clinicalFormatModel({
        ...createClinicalFormatDto,
        code: originalFormat.code,
        version: nextVersion,
        createdBy: new Types.ObjectId(userId),
        changes: [
          {
            changedAt: new Date(),
            changedBy: userId,
            changedByName: 'System', // This should be populated from user service
            changeType: ChangeType.VERSION_CREATED,
            description: `New version ${nextVersion} created`,
            previousVersion: originalFormat.version,
            newVersion: nextVersion,
          },
        ],
      });

      return await newVersion.save();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets format history by code
   */
  async getHistoryByCode(code: string): Promise<ClinicalFormatDocument[]> {
    try {
      return await this.clinicalFormatModel
        .find({ code, deletedAt: null })
        .sort({ version: -1 })
        .lean();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Builds filters for clinical formats query
   */
  private buildFilters(filterDto?: FilterClinicalFormatDto) {
    if (!filterDto) {
      return {};
    }

    const filters: any = {};

    if (filterDto.text) {
      filters.$or = [
        { name: { $regex: filterDto.text, $options: 'i' } },
        { code: { $regex: filterDto.text, $options: 'i' } },
        { description: { $regex: filterDto.text, $options: 'i' } },
        { tags: { $in: [new RegExp(filterDto.text, 'i')] } },
      ];
    }

    if (filterDto.category) {
      filters.category = filterDto.category;
    }

    if (filterDto.area) {
      filters.area = filterDto.area;
    }

    if (filterDto.status) {
      filters.status = filterDto.status;
    }

    if (filterDto.isActive !== undefined) {
      filters.isActive = filterDto.isActive;
    }

    if (filterDto.tags) {
      const tagArray = filterDto.tags.split(',').map((tag) => tag.trim());

      filters.tags = { $in: tagArray };
    }

    return filters;
  }

  /**
   * Builds filters for clinical format responses query
   */
  private buildFiltersResponse(filterDto?: FilterClinicalFormatResponseDto) {
    if (!filterDto) {
      return {};
    }

    const filters: any = {};

    if (filterDto.text) {
      filters.$or = [
        { eventNumber: { $regex: filterDto.text, $options: 'i' } },
        { documentNumber: { $regex: filterDto.text, $options: 'i' } },
        { admissionNumber: { $regex: filterDto.text, $options: 'i' } },
        { fullName: { $regex: filterDto.text, $options: 'i' } },
        { createdByUser: { $regex: filterDto.text, $options: 'i' } },
        { code: { $regex: filterDto.text, $options: 'i' } },
        { name: { $regex: filterDto.text, $options: 'i' } },
        { description: { $regex: filterDto.text, $options: 'i' } },
        { category: { $regex: filterDto.text, $options: 'i' } },
        { area: { $regex: filterDto.text, $options: 'i' } },
      ];
    }

    if (filterDto.eventNumber) {
      filters.eventNumber = filterDto.eventNumber;
    }

    if (filterDto.documentNumber) {
      filters.documentNumber = filterDto.documentNumber;
    }

    if (filterDto.admissionNumber) {
      filters.admissionNumber = filterDto.admissionNumber;
    }

    if (filterDto.createdByUser) {
      filters.createdByUser = filterDto.createdByUser;
    }

    return filters;
  }
}
