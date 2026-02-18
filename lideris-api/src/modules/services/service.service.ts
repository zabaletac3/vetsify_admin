import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreateServiceDto } from '@shared/dtos/services/create-service.dto';
import { Service, ServiceDocument } from '@shared/schemas/service.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { UpdateServiceDto } from '@shared/dtos/services/update-service.dto';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { SearchDto } from '@shared/dtos/search.dto';
import { SearchProductServiceResponseDto } from '@shared/dtos/purchase-request/search-product-service.dto';
import { CreateProductOrServiceDto } from '@shared/dtos/purchase-request/create-product-service.dto';
import {
  SupplierCategory,
  SupplierCategoryDocument,
} from '@shared/schemas/category-supplier.schema';

import { ServiceCategoryService } from './service-category.service';

@Injectable()
export class ServiceService {
  private sharedPopulateOptions = {
    path: 'categoryServiceId',
    //model: Category.name,
  };

  constructor(
    @InjectModel(Service.name)
    private serviceModel: Model<ServiceDocument>,
    @InjectModel(SupplierCategory.name)
    private supplierCategoryModel: Model<SupplierCategoryDocument>,
    private categoryService: ServiceCategoryService,
  ) {}

  async create(createServiceDto: CreateServiceDto): Promise<Service> {
    try {
      const code = await this.generateCategoryCode(
        createServiceDto.categoryServiceId.toString(),
        createServiceDto.companyId.toString(),
      );

      await ValidateUniqueFields.validateUniqueFieldsCombinations(this.serviceModel, {
        ...createServiceDto,
        code,
      });

      const service = new this.serviceModel({ ...createServiceDto, code });

      await service.save();

      return service;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Create a new service for purchase request and returns a SearchProductServiceResponseDto
   * @param createProductOrServiceDto - The service data
   * @returns The created service
   */
  async createPurchaseRequestService(
    createProductOrServiceDto: CreateProductOrServiceDto,
  ): Promise<SearchProductServiceResponseDto> {
    try {
      const { name, images, description } = createProductOrServiceDto;
      const newService = new this.serviceModel({
        ...createProductOrServiceDto,
        inRevision: true,
        isActive: false,
      });

      if (createProductOrServiceDto.categorySupplierIds) {
        await this.validateCategorySupplier(createProductOrServiceDto.categorySupplierIds);
      }

      const service = await newService.save();

      const response: SearchProductServiceResponseDto = {
        type: createProductOrServiceDto.type,
        id: service._id.toString(),
        name: name,
        description: description,
        image: images,
        inRevision: true,
        lastPurchaseDate: null,
        price: 0,
      };

      return response;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async findAll(
    companyId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Service>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = pagination;

      const [services, total] = await Promise.all([
        this.serviceModel
          .find({ companyId: new Types.ObjectId(companyId) })
          .where({ deletedAt: null })
          .populate(this.sharedPopulateOptions)
          .skip(skip)
          .limit(limit)
          .lean(),
        this.serviceModel.countDocuments({ companyId: new Types.ObjectId(companyId) }),
      ]);

      return paginateDataUtil(services, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get services with search filter and company id
   * @param companyId - The company ID
   * @param paginationSearchDto - The pagination and search
   * @returns The services with the pagination
   */
  async searchServices(
    companyId: string,
    paginationSearchDto: SearchDto & { type?: string },
  ): Promise<PaginationResponseDto<Service>> {
    try {
      const { search, type, skip, limit } = paginationSearchDto;

      //query to get services with company id, is active and search filter
      const query: FilterQuery<Service> = {
        companyId: new Types.ObjectId(companyId),
        isActive: true,
      };

      //if type is provided, add the type filter to the query
      if (type && (type === 'product' || type === 'service')) {
        query.type = type;
      }

      //if search is not empty, add the search filter to the query
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { code: { $regex: search, $options: 'i' } },
          { cupsCode: { $regex: search, $options: 'i' } },
        ];
      }

      //get services with the query and populate the categoryServiceId
      const [services, total] = await Promise.all([
        this.serviceModel
          .find(query)
          .populate(this.sharedPopulateOptions)
          .skip(skip || 0)
          .limit(limit || 10)
          .lean(),
        this.serviceModel.countDocuments(query),
      ]);

      //return the services with the pagination
      return paginateDataUtil(services, total, paginationSearchDto);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async findOne(id: string): Promise<ServiceDocument> {
    try {
      const service = await this.serviceModel
        .findById(id)
        .where({ deletedAt: null })
        .populate(this.sharedPopulateOptions)
        .exec();

      if (!service) {
        throw new HttpException('Service not found', HttpStatus.NOT_FOUND);
      }

      return service;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async findByIds(ids: string[]): Promise<Service[]> {
    try {
      return await this.serviceModel.find({ _id: { $in: ids } }).exec();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async update(id: string, updateServiceDto: UpdateServiceDto): Promise<Service> {
    try {
      const service = await this.findOne(id);

      await ValidateUniqueFields.validateUniqueFieldsCombinations(this.serviceModel, {
        ...updateServiceDto,
        companyId: service.companyId,
      });

      return await this.serviceModel.findByIdAndUpdate(id, updateServiceDto, { new: true });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      const service = await this.findOne(id);

      if (service.inRevision && !service.isActive) {
        return await this.serviceModel.findByIdAndDelete(id);
      }

      return await this.serviceModel.findByIdAndUpdate(id, {
        deletedAt: new Date(),
        isActive: false,
      });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async generateCategoryCode(
    categoryServiceId: string,
    companyId: string,
  ): Promise<string> {
    try {
      const category = await this.categoryService.findOne(categoryServiceId);
      const cleanedName = category.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z\s]/gi, '');
      const words = cleanedName.split(/\s+/);

      const acronym = words
        .map((word) => (word[0] || '') + (word[word.length - 1] || ''))
        .join('')
        .toUpperCase();

      const totalLetters = cleanedName.replace(/\s+/g, '').length;

      const serviceCount = await this.serviceModel.countDocuments({
        companyId: new Types.ObjectId(companyId),
        categoryServiceId: new Types.ObjectId(categoryServiceId),
      });

      const code = `SERV-${acronym}${totalLetters}-${serviceCount + 1}`;

      return code;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async validateCategorySupplier(categorySupplierId: string[]): Promise<void> {
    try {
      for (const id of categorySupplierId) {
        const categorySupplier = await this.supplierCategoryModel.exists({
          _id: id,
          deletedAt: null,
        });

        if (!categorySupplier) {
          throw new HttpException(`Category supplier ${id} not found`, HttpStatus.NOT_FOUND);
        }
      }
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
