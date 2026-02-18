import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { CreateServiceCategoryDto } from '@shared/dtos/services/create-service-category.dto';
import { UpdateServiceCategoryDto } from '@shared/dtos/services/update-service-category.dto';
import { ServiceCategory, ServiceCategoryDocument } from '@shared/schemas/service-category.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { Model, Types } from 'mongoose';

@Injectable()
export class ServiceCategoryService {
  constructor(
    @InjectModel(ServiceCategory.name)
    private serviceCategoryModel: Model<ServiceCategoryDocument>,
  ) {}

  /**
   * Create a new category
   * @param createServiceCategoryDto
   * @returns Category
   */
  async create(createServiceCategoryDto: CreateServiceCategoryDto): Promise<ServiceCategory> {
    try {
      await ValidateUniqueFields.validateUniqueFieldsCombinations(
        this.serviceCategoryModel,
        createServiceCategoryDto,
      );

      const category = new this.serviceCategoryModel(createServiceCategoryDto);

      await category.save();

      return category;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all categories
   * @param companyId
   * @param pagination
   * @returns Category[]
   */
  async findAll(
    companyId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<ServiceCategory>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = pagination;

      const [categories, total] = await Promise.all([
        this.serviceCategoryModel
          .find({ companyId: new Types.ObjectId(companyId) })
          .where({ deletedAt: null })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.serviceCategoryModel.countDocuments({ companyId: new Types.ObjectId(companyId) }),
      ]);

      return paginateDataUtil(categories, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a category by ID
   * @param id
   * @returns Category
   */
  async findOne(id: string): Promise<ServiceCategory> {
    try {
      const category = await this.serviceCategoryModel
        .findById(id)
        .where({ deletedAt: null })
        .exec();

      if (!category) {
        throw new HttpException('Category not found', HttpStatus.NOT_FOUND);
      }

      return category;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a category by ID
   * @param id
   * @param updateServiceCategoryDto
   * @returns Category
   */
  async update(
    id: string,
    updateServiceCategoryDto: UpdateServiceCategoryDto,
  ): Promise<ServiceCategory> {
    try {
      await this.findOne(id);

      return await this.serviceCategoryModel.findByIdAndUpdate(id, updateServiceCategoryDto, {
        new: true,
      });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Remove a category by ID
   * @param id
   * @returns void
   */
  async remove(id: string): Promise<void> {
    try {
      await this.findOne(id);

      await this.serviceCategoryModel.findByIdAndUpdate(id, {
        deletedAt: new Date(),
        isActive: false,
      });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
