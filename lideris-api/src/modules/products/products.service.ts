import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { CreateProductDto } from '@shared/dtos/products/create-product.dto';
import { QueryProductDto } from '@shared/dtos/products/query.dto';
import { UpdateProductDto } from '@shared/dtos/products/update-product.dto';
import { CreateProductOrServiceDto } from '@shared/dtos/purchase-request/create-product-service.dto';
import { SearchProductServiceResponseDto } from '@shared/dtos/purchase-request/search-product-service.dto';
import { SearchDto } from '@shared/dtos/search.dto';
import {
  SupplierCategory,
  SupplierCategoryDocument,
} from '@shared/schemas/category-supplier.schema';
import { Company } from '@shared/schemas/company.schema';
import { InventoryLots } from '@shared/schemas/inventory-lots.schema';
import { Inventory, InventoryMovement } from '@shared/schemas/inventory.schema';
import { ProductCategory } from '@shared/schemas/product-category.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { Model, FilterQuery, Types } from 'mongoose';

import { CompaniesService } from '../companies/companies.service';
import { DepartmentsService } from '../companies/deparments.service';
import { InventoryCreatedEvent } from '../events/inventories.events';
import { SuppliersService } from '../suppliers/suppliers.service';
import { WarehouseService } from '../warehouse/warehouse.service';

import { ProductsCategoryService } from './products-category.service';

@Injectable()
export class ProductsService {
  private sharedPopulateOptions = [
    {
      path: 'categoryId',
      model: ProductCategory.name,
    },
    {
      path: 'companyId',
      model: Company.name,
    },
    {
      path: 'inventory',
      model: Inventory.name,
    },
    {
      path: 'movementHistory',
      model: InventoryMovement.name,
    },
    {
      path: 'lots',
      model: InventoryLots.name,
    },
  ];

  constructor(
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectModel(SupplierCategory.name)
    private supplierCategoryModel: Model<SupplierCategoryDocument>,
    private categoryService: ProductsCategoryService,
    private readonly eventEmitter: EventEmitter2,
    private readonly companyService: CompaniesService,
    private readonly departmentService: DepartmentsService,
    private readonly warehouseService: WarehouseService,
    private readonly supplierService: SuppliersService,
    private readonly eventEmmiter: EventEmitter2,
  ) {}

  /**
   * Create a new product and emits a `product.created` event if initial stock is greater than zero.
   *
   * @param {CreateProductDto} createProductDto - Product data including category, supplier, and inventory info.
   * @returns {Promise<Product>} The created product document.
   *
   * @throws {HttpException} If:
   * - Required category fields are missing,
   * - Unique field constraints are violated,
   * - Linked entities (company, category, supplier, warehouse, department) are not found,
   * - Or slot validation fails.
   *
   * @event `product.created` — Triggers inventory creation if quantity > 0.
   * @listener `InventoriesEventsListener`
   * @payload `{ productId: string, currentStock: number, warehouseId: string, departmentId: string, slot?: string }`
   */
  async create(createProductDto: CreateProductDto): Promise<Product> {
    try {
      await Promise.all([
        ValidateUniqueFields.validateUniqueFields(this.productModel, createProductDto),
        this.companyService.findCompanyById(createProductDto.companyId.toString()),
      ]);

      const category = await this.categoryService.findById(String(createProductDto.categoryId));

      if (category && category.requiredFields) {
        // const invalidFields = category.requiredFields.filter((field) => !createProductDto[field]);
        // if (invalidFields.length > 0) {
        //   throw new HttpException(
        //     `The following fields are required: ${invalidFields.join(', ')}`,
        //     HttpStatus.BAD_REQUEST,
        //   );
        // }
      }

      if (createProductDto.supplierId) {
        await this.supplierService.findSupplierById(createProductDto.supplierId.toString());
      }

      const product = new this.productModel(createProductDto);

      if (createProductDto?.quantity > 0) {
        const warehouse = await this.warehouseService.findOne(
          createProductDto.warehouseId.toString(),
        );

        if (warehouse.companyId.toString() !== createProductDto.companyId.toString()) {
          throw new HttpException('Warehouse not associated with company', HttpStatus.BAD_REQUEST);
        }

        const warehpuseSlots = warehouse.slots;

        if (createProductDto.slot) {
          if (!warehpuseSlots.includes(createProductDto.slot)) {
            throw new HttpException('Slot not found', HttpStatus.BAD_REQUEST);
          }
        }

        const departament = await this.departmentService.findDepartmentById(
          createProductDto.departmentId.toString(),
        );

        if (departament.companyId.toString() !== createProductDto.companyId.toString()) {
          throw new HttpException('Department not associated with company', HttpStatus.BAD_REQUEST);
        }

        await product.save();

        this.eventEmitter.emit(
          'product.created',
          new InventoryCreatedEvent(
            product._id.toString(),
            createProductDto.warehouseId.toString(),
            createProductDto.departmentId.toString(),
            createProductDto.quantity,
            createProductDto?.slot,
          ),
        );
      }

      await product.save();

      return product;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Create a new product or service for purchase request and returns a SearchProductServiceResponseDto
   * @param createProductOrServiceDto - The product or service data
   * @returns The created product or service
   */
  async createPurchaseRequestProduct(
    createProductOrServiceDto: CreateProductOrServiceDto,
  ): Promise<SearchProductServiceResponseDto> {
    try {
      console.log(createProductOrServiceDto);
      const { name, images, description } = createProductOrServiceDto;

      const newProduct = new this.productModel({
        ...createProductOrServiceDto,
        inRevision: true,
        isActive: false,
        requiresBatch: false,
      });

      if (createProductOrServiceDto.categorySupplierIds) {
        await this.validateCategorySupplier(createProductOrServiceDto.categorySupplierIds);
      }

      const product = await newProduct.save();

      const response: SearchProductServiceResponseDto = {
        type: createProductOrServiceDto.type,
        id: product._id.toString(),
        name: name,
        description: description,
        image: images,
        weight: product.weight,
        dimensions: product.dimensions,
        unitMeasure: product.unitMeasure,
        inRevision: true,
        lastPurchaseDate: null,
        price: 0,
      };

      this.eventEmitter.emit('product.created', new InventoryCreatedEvent(String(product._id)));

      return response;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all products
   * @param pagination - The pagination
   * @param companyId - The company id
   * @returns The found products
   */
  async findAll(
    pagination: PaginationDto,
    companyId: string,
  ): Promise<PaginationResponseDto<Product>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = pagination;

      const [products, total] = await Promise.all([
        this.productModel
          .find()
          .where({ deletedAt: null, companyId })
          .populate(this.sharedPopulateOptions)
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        this.productModel.countDocuments({ deletedAt: null, companyId }),
      ]);

      return paginateDataUtil(products, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Search for products
   * @param query - The query
   * @returns The found products
   */
  async search(query: QueryProductDto, pagination: PaginationDto): Promise<Product[]> {
    try {
      const stringFields = Object.keys(query).filter((key) => typeof query[key] === 'string');

      const booleanFields = Object.keys(query).filter((key) => typeof query[key] === 'boolean');

      const numberFields = Object.keys(query).filter((key) => typeof query[key] === 'number');

      const dateFields: Record<string, Date> = {};

      if (query.invimaExpirationDate) {
        dateFields.invimaExpirationDate = new Date(query.invimaExpirationDate);
      }

      /*if (query.batchExpirationDate) {
        dateFields.batchExpirationDate = new Date(query.batchExpirationDate);
      }*/

      const queryForValidation = {};

      stringFields.forEach((field) => {
        queryForValidation[field] = { $regex: query[field], $options: 'i' };
      });

      booleanFields.forEach((field) => {
        queryForValidation[field] = query[field];
      });

      numberFields.forEach((field) => {
        queryForValidation[field] = query[field];
      });

      Object.keys(dateFields).forEach((field) => {
        queryForValidation[field] = { $gte: dateFields[field] };
      });

      return await this.productModel
        .find(queryForValidation)
        .populate(this.sharedPopulateOptions)
        .skip(pagination.skip || 0)
        .limit(pagination.limit || 10)
        .lean()
        .exec();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Search for products in the company by text
   * @param companyId - The company id
   * @param paginationSearchDto - The pagination and search
   * @returns The found products
   */
  async searchProducts(
    companyId: string,
    paginationSearchDto: SearchDto & { type?: string },
  ): Promise<PaginationResponseDto<Product>> {
    try {
      const { search, type, skip, limit } = paginationSearchDto;

      //query to get products with company id, is active and search filter
      const query: FilterQuery<Product> = {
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
          { brand: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { laboratory: { $regex: search, $options: 'i' } },
          { invimaCode: { $regex: search, $options: 'i' } },
          { cumCode: { $regex: search, $options: 'i' } },
        ];
      }

      //get products with the query and populate the categoryId
      const [products, total] = await Promise.all([
        this.productModel
          .find(query)
          .populate(this.sharedPopulateOptions)
          .skip(skip || 0)
          .limit(limit || 10)
          .lean()
          .exec(),
        this.productModel.countDocuments(query),
      ]);

      //return the products with the pagination
      return paginateDataUtil(products, total, paginationSearchDto);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
  /**
   * Find a product by id
   * @param id - The product id
   * @returns The found product
   */
  async findOne(id: string): Promise<ProductDocument> {
    try {
      const product = await this.productModel
        .findById(new Types.ObjectId(id))
        .where({ deletedAt: null })
        .populate(this.sharedPopulateOptions)
        .lean();

      if (!product) {
        throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
      }

      return product;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find products by ids
   * @param ids - The product ids
   * @returns The found products
   */
  async findByIds(ids: string[]): Promise<Product[]> {
    try {
      return await this.productModel.find({ _id: { $in: ids } }).exec();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a product
   * @param id - The product id
   * @param updateProductDto - The product data
   * @returns The updated product
   */
  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    try {
      await this.findOne(id);

      /*if (updateProductDto.price) {
        const taxes = breakdownTaxes(updateProductDto.price);

        product.price = updateProductDto.price;
        product.taxAmount = taxes.taxAmount;
        product.basePrice = taxes.basePrice;
      }*/

      return await this.productModel.findByIdAndUpdate(id, updateProductDto, { new: true });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Remove a product
   * @param id - The product id
   * @returns The removed product
   */
  async remove(id: string): Promise<void> {
    try {
      const product = await this.findOne(id);

      if (product.inRevision && !product.isActive) {
        return await this.productModel.findByIdAndDelete(id);
      }

      return await this.productModel.findByIdAndUpdate(id, {
        deletedAt: new Date(),
        isActive: false,
      });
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
