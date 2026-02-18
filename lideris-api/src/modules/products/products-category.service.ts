import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ProductCategory, ProductCategoryDocument } from '@shared/schemas/product-category.schema';
import { Model } from 'mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { getSchemaFields } from '@shared/utils/get-schema-fields.util';
import { Company } from '@shared/schemas/company.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';

import { UpdateProductCategoryDto } from '../../shared/dtos/products/update-product-category.dto';
import { CreateProductCategoryDto } from '../../shared/dtos/products/create-product-category.dto';
import { CompaniesService } from '../companies/companies.service';

@Injectable()
export class ProductsCategoryService {
  constructor(
    @InjectModel(ProductCategory.name)
    private categoryModel: Model<ProductCategoryDocument>,
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    private readonly companyService: CompaniesService,
  ) {}

  /**
   * Create a new category
   * @param createCategoryDto
   * @returns Category
   */
  async create(createCategoryDto: CreateProductCategoryDto): Promise<ProductCategory> {
    try {
      /*const productFields = getSchemaFields(this.productModel);

      if (createCategoryDto.requiredFields) {
        const invalidFields = createCategoryDto.requiredFields.filter(
          (field) => !productFields.includes(field),
        );

        if (invalidFields.length > 0) {
          throw new HttpException(
            `The following fields do not exist in Product: ${invalidFields.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      await ValidateUniqueFields.validateUniqueFieldsCombinations(
        this.categoryModel,
        createCategoryDto,
      );*/

      await this.companyService.findCompanyById(createCategoryDto.companyId.toString());

      const category = new this.categoryModel(createCategoryDto);

      await category.save();

      return category;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all categories
   * @param companyId - The company id
   * @param pagination - The pagination
   * @returns Category[]
   */
  async findAll(
    companyId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<ProductCategory>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = pagination;

      const [categories, total] = await Promise.all([
        this.categoryModel
          .find()
          .where({ deletedAt: null, companyId })
          .populate({
            path: 'companyId',
            model: Company.name,
            select: 'name ',
          })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        this.categoryModel.countDocuments({ deletedAt: null, companyId }),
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
  async findById(id: string): Promise<ProductCategory> {
    try {
      const category = await this.categoryModel
        .findById(id)
        .where({ deletedAt: null })
        .populate({
          path: 'companyId',
          model: Company.name,
          select: 'name ',
        })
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
   * @param updateCategoryDto
   * @returns Category
   */
  async update(id: string, updateCategoryDto: UpdateProductCategoryDto): Promise<ProductCategory> {
    try {
      return await this.categoryModel.findByIdAndUpdate(id, updateCategoryDto, {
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
      await this.findById(id);

      await this.categoryModel.findByIdAndUpdate(id, { deletedAt: new Date() });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
