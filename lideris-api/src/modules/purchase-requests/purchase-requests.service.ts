import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreatePurchaseRequestDto } from '@shared/dtos/purchase-request/create-purchase-request.dto';
import PaginationPurchaseRequestDto from '@shared/dtos/purchase-request/pagination-purchase-request.dto';
import { PurchaseItemType, PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { Company } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { ItemPurchase, PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { User } from '@shared/schemas/user.schema';
import { Model, Types } from 'mongoose';
import { UpdatePurchaseRequestDto } from '@shared/dtos/purchase-request/update-purchase-request.dto';
import { Role } from '@shared/schemas/role.schema';
import { Position } from '@shared/schemas/position.schema';
import { Product } from '@shared/schemas/product.schema';
import { Service } from '@shared/schemas/service.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SearchDto } from '@shared/dtos/search.dto';
import { SearchProductServiceResponseDto } from '@shared/dtos/purchase-request/search-product-service.dto';
import { Area } from '@shared/schemas/area.schema';
import { CreateProductOrServiceDto } from '@shared/dtos/purchase-request/create-product-service.dto';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';
import { JobType } from '@shared/constants/queue.constants';
import {
  ItemSnapshot,
  PurchaseOrder,
  PurchaseOrderDocument,
} from '@shared/schemas/purchase-order.schema';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';

import { CompaniesService } from '../companies/companies.service';
import { ProductsService } from '../products/products.service';
import { ServiceService } from '../services/service.service';
import { JobsService } from '../jobs/jobs.service';

import { PurchaseRequestStateContext } from './handle-state/purchase-request-state.context';
import { StateHandlerFactory } from './state-machine/state-handler.factory';
import { StateContextInterface } from './state-machine/interfaces/state-context.interface';

@Injectable()
export class PurchaseRequestsService {
  private readonly logger = new Logger(PurchaseRequestsService.name);

  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequest>,
    @InjectModel(Area.name)
    private areaModel: Model<Area>,
    @InjectModel(Department.name)
    private departmentModel: Model<Department>,
    @InjectModel(PurchaseOrder.name)
    private purchaseOrderModel: Model<PurchaseOrderDocument>,
    private readonly productService: ProductsService,
    private readonly serviceService: ServiceService,
    private readonly eventEmitter: EventEmitter2,
    private readonly companiesService: CompaniesService,
    private readonly jobsService: JobsService,
    private readonly stateContext: PurchaseRequestStateContext,
    private readonly stateHandlerFactory: StateHandlerFactory,
  ) {}

  public populatedPurchaseRequest = [
    {
      path: 'companyId',
      model: Company.name,
      select: 'name logo',
    },
    {
      path: 'department',
      model: Department.name,
      select: 'name',
    },
    {
      path: 'area',
      model: Area.name,
      select: 'name',
    },
    {
      path: 'department',
      model: Department.name,
      select: 'name',
    },
    {
      path: 'requestBy',
      model: User.name,
      select: '-loginHistory -permissions -password -createdAt -updatedAt -deletedAt',
      populate: [
        {
          path: 'role',
          model: Role.name,
          select: 'name',
        },
        {
          path: 'position',
          model: Position.name,
          populate: {
            path: 'departmentId',
            model: Department.name,
          },
        },
      ],
    },
    {
      path: 'items.idProduct',
      model: Product.name,
      populate: {
        path: 'inventory',
      },
    },
    {
      path: 'items.idService',
      model: Service.name,
    },
    {
      path: 'stockedBy',
      model: User.name,
      select: 'fullName username name lastName',
    },
    {
      path: 'evidences.documentId',
      model: 'Document',
      options: {
        lean: true,
        // sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
      },
      populate: {
        path: 'documentIds',
        model: 'Document',
        options: {
          lean: true,
          // sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
        },
      },
    },
    {
      path: 'partiallyApprovedBy',
      model: User.name,
      select: 'fullName username name lastName',
    },
    {
      path: 'previousPurchaseOrderId',
      model: PurchaseOrder.name,
      select: '_id serial',
    },
  ];

  /**
   * Create a new purchase request
   * @param createPurchaseRequestDto - Data to create the request
   * @returns The created purchase request
   */
  async create(
    createPurchaseRequestDto: CreatePurchaseRequestDto,
    user?: string,
  ): Promise<PurchaseRequest> {
    try {
      const purchaseRequest = new this.purchaseRequestModel(createPurchaseRequestDto);

      if (user) {
        purchaseRequest.requestBy = new Types.ObjectId(user);
      } else {
        throw new HttpException('User token not found', HttpStatus.UNAUTHORIZED);
      }

      if (
        createPurchaseRequestDto.isContractExtension &&
        createPurchaseRequestDto.items &&
        createPurchaseRequestDto.items.length > 0
      ) {
        throw new HttpException(
          'ITEMS_NOT_ALLOWED_WHEN_CONTRACT_EXTENSION',
          HttpStatus.BAD_REQUEST,
        );
      }

      const servicesItems = [];
      const productsItems = [];

      purchaseRequest.items.forEach((item) => {
        if (item.idService) {
          item.type = PurchaseItemType.service;
          servicesItems.push(item.idService.toString());
        } else {
          item.type = PurchaseItemType.product;
          productsItems.push(item.idProduct.toString());
        }
      });

      const [existingCompany, area, department, existingServices, existingProducts] =
        await Promise.all([
          this.companiesService.existsCompany(createPurchaseRequestDto.companyId),
          this.areaModel.findById(createPurchaseRequestDto.area).select('companyId').lean(),
          this.departmentModel
            .findById(createPurchaseRequestDto.department)
            .select('companyId')
            .lean(),
          servicesItems.length > 0 ? this.serviceService.findByIds(servicesItems) : [],
          productsItems.length > 0 ? this.productService.findByIds(productsItems) : [],
        ]);

      if (!area) throw new HttpException('Area not found', HttpStatus.NOT_FOUND);

      if (!department) throw new HttpException('Department not found', HttpStatus.NOT_FOUND);

      if (area.companyId.toString() !== createPurchaseRequestDto.companyId.toString())
        throw new HttpException('Area not associated with company', HttpStatus.BAD_REQUEST);

      if (department.companyId.toString() !== createPurchaseRequestDto.companyId.toString())
        throw new HttpException('Department not associated with company', HttpStatus.BAD_REQUEST);

      // Verify if some items are missing
      const existingServiceIds = new Set(existingServices.map((s) => s._id.toString()));
      const existingProductIds = new Set(existingProducts.map((p) => p._id.toString()));

      const missingServices = servicesItems.filter((id) => !existingServiceIds.has(id.toString()));
      const missingProducts = productsItems.filter((id) => !existingProductIds.has(id.toString()));

      if (missingServices.length > 0 || missingProducts.length > 0) {
        throw new HttpException(
          `Items not found: ${
            missingServices.length > 0 ? `Services: ${missingServices.join(', ')}` : ''
          }${missingProducts.length > 0 ? `Products: ${missingProducts.join(', ')}` : ''}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (
        createPurchaseRequestDto.isContractExtension &&
        !createPurchaseRequestDto.previousPurchaseOrderId
      ) {
        throw new HttpException(
          'PREVIOUS_PURCHASE_ORDER_ID_REQUIRED_WHEN_CONTRACT_EXTENSION',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (
        createPurchaseRequestDto.isContractExtension &&
        createPurchaseRequestDto.previousPurchaseOrderId
      ) {
        const previousPurchaseOrder = await this.purchaseOrderModel.findById(
          createPurchaseRequestDto.previousPurchaseOrderId,
          { _id: 1, items: 1, status: 1, companyId: 1 },
        );

        if (!previousPurchaseOrder) {
          throw new HttpException('PREVIOUS_PURCHASE_ORDER_NOT_FOUND', HttpStatus.NOT_FOUND);
        }
        if (
          previousPurchaseOrder.companyId.toString() !==
          createPurchaseRequestDto.companyId.toString()
        ) {
          throw new HttpException(
            'PREVIOUS_PURCHASE_ORDER_NOT_ASSOCIATED_WITH_COMPANY',
            HttpStatus.BAD_REQUEST,
          );
        }

        if (
          previousPurchaseOrder.status !== PurchaseOrderStatus.approved &&
          previousPurchaseOrder.status !== PurchaseOrderStatus.delivered &&
          previousPurchaseOrder.status !== PurchaseOrderStatus.received
        ) {
          throw new HttpException('PREVIOUS_PURCHASE_ORDER_NOT_APPROVED', HttpStatus.BAD_REQUEST);
        }

        purchaseRequest.items = previousPurchaseOrder.items.map(
          (item: ItemSnapshot): ItemPurchase => {
            if (item.type === PurchaseItemType.service) {
              const itemPurchase: ItemPurchase = {
                idService: item.itemId,
                type: PurchaseItemType.service,
                quantity: item.quantity,
              };

              console.log('itemPurchase', itemPurchase);

              return itemPurchase;
            } else {
              const itemPurchase: ItemPurchase = {
                idProduct: item.itemId,
                type: PurchaseItemType.product,
                quantity: item.quantity,
              };

              return itemPurchase;
            }
          },
        );
      }

      const purchaseRequestCreated = await purchaseRequest.save();

      return purchaseRequestCreated;
    } catch (error) {
      console.log(error);
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Create a new product or service for purchase request and returns a SearchProductServiceResponseDto
   * @param createProductOrServiceDto - The product or service data
   * @returns The created product or service
   */
  async createPurchaseRequestProductOrService(
    createProductOrServiceDto: CreateProductOrServiceDto,
  ): Promise<SearchProductServiceResponseDto> {
    try {
      if (createProductOrServiceDto.type === PurchaseItemType.product) {
        return this.productService.createPurchaseRequestProduct(createProductOrServiceDto);
      } else if (createProductOrServiceDto.type === PurchaseItemType.service) {
        return this.serviceService.createPurchaseRequestService(createProductOrServiceDto);
      }
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all purchase requests with pagination
   * @param paginationPurchaseRequestDto - Pagination and filter options
   * @returns Array of purchase requests
   */
  async findAll(
    companyId: string,
    filters: AbacFilter,
    paginationPurchaseRequestDto: PaginationPurchaseRequestDto,
  ): Promise<PaginationResponseDto<PurchaseRequest>> {
    try {
      const ObjectIdRegex = /^[0-9a-fA-F]{24}$/;

      if (!ObjectIdRegex.test(companyId)) {
        throw new HttpException('Company ID is not a valid ObjectId', HttpStatus.BAD_REQUEST);
      }

      await this.companiesService.existsCompany(companyId);

      const {
        status,
        isUrgent,
        title,
        description,
        priority,
        skip = 0,
        limit = 10,
      } = paginationPurchaseRequestDto;

      const baseFilter: Record<string, any> = {
        deletedAt: null,
        companyId: new Types.ObjectId(companyId),
      };

      if (Object.keys(filters).length > 0) {
        Object.assign(baseFilter, filters);
      }

      console.log('BASE FILTER ->', baseFilter);

      const filter: Record<string, any> = {
        ...baseFilter,
        ...(status && { status }),
        ...(isUrgent && { isUrgent }),
        ...(title && { title: { $regex: title, $options: 'i' } }),
        ...(description && { description: { $regex: description, $options: 'i' } }),
        ...(priority && { priority: { $regex: priority, $options: 'i' } }),
      };

      const [purchaseData, total] = await Promise.all([
        this.purchaseRequestModel
          .find(filter)
          .sort({ createdAt: 1 })
          .skip(skip)
          .limit(limit)
          .populate(this.populatedPurchaseRequest)
          .lean(),
        this.purchaseRequestModel.countDocuments(filter),
      ]);

      const paginatedPurchaseRequests = paginateDataUtil(
        purchaseData,
        total,
        paginationPurchaseRequestDto,
      );

      return paginatedPurchaseRequests;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a purchase request by ID
   * @param id - The request ID
   * @returns The found purchase request
   */
  async findById(id: string): Promise<PurchaseRequest> {
    try {
      const purchaseRequest = await this.purchaseRequestModel
        .findById(id)
        .populate(this.populatedPurchaseRequest)
        .lean();

      if (!purchaseRequest) {
        throw new HttpException('Purchase request not found', HttpStatus.NOT_FOUND);
      }

      return purchaseRequest;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get products and services with search filter and company id
   * @param companyId - The company ID
   * @param pagination - The pagination
   * @returns The products and services search in the DTO SearchProductServiceResponseDto
   */
  async getProductsAndServicesSearch(
    companyId: string,
    pagination: SearchDto,
  ): Promise<PaginationResponseDto<SearchProductServiceResponseDto>> {
    try {
      const { search } = pagination;

      //get products and services with search filter and company id in the DTO SearchProductServiceResponseDto
      const [products, services] = await Promise.all([
        this.productService.searchProducts(companyId, { search, skip: 0, limit: 25 }),
        this.serviceService.searchServices(companyId, { search, skip: 0, limit: 25 }),
      ]);

      const allItems: SearchProductServiceResponseDto[] = [];

      await Promise.all([
        //process products in the DTO SearchProductServiceResponseDto
        (async () => {
          if (products.items.length > 0) {
            for (const product of products.items) {
              allItems.push({
                type: PurchaseItemType.product,
                id: product._id.toString(),
                name: product.name,
                description: product.description,
                image: product.images,
                lastPurchaseDate: product.lastPurchaseDate || null,
                //TODO: Add price when the relation with the taxes is created
                price: 0,
              });
            }
          }
        })(),

        //process services in the DTO SearchProductServiceResponseDto
        (async () => {
          if (services.items.length > 0) {
            for (const service of services.items) {
              allItems.push({
                type: PurchaseItemType.service,
                id: service._id.toString(),
                name: service.name,
                description: service.description,
                image: [],
                lastPurchaseDate: service.lastPurchaseDate || null,
                //TODO: Add price when the relation with the taxes is created
                price: 0,
              });
            }
          }
        })(),
      ]);

      //sort all array by name
      allItems.sort((a, b) => a.name.localeCompare(b.name));

      return paginateDataUtil(allItems, allItems.length, pagination, false);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a purchase request
   * @param id - The request ID
   * @param updatePurchaseRequestDto - Data to update
   * @returns The updated purchase request
   */
  async update(
    id: string,
    updatePurchaseRequestDto: UpdatePurchaseRequestDto,
    userId?: string,
  ) /* : Promise<PurchaseRequest> */ {
    const purchaseRequest = await this.purchaseRequestModel.findById(id);

    if (updatePurchaseRequestDto.area) {
      if (!purchaseRequest) {
        throw new HttpException('PURCHASE_REQUEST_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const area = await this.areaModel.findById(updatePurchaseRequestDto.area).select('companyId');

      if (!area) {
        throw new HttpException('Area not found', HttpStatus.NOT_FOUND);
      }

      const areaCompanyId = area.companyId?.toString();
      const requestCompanyId =
        (purchaseRequest.companyId as any)?._id?.toString() ||
        purchaseRequest.companyId?.toString();

      if (areaCompanyId !== requestCompanyId) {
        throw new HttpException('Area not associated with company', HttpStatus.BAD_REQUEST);
      }
    }

    let updateQuery: Record<string, any> = { ...updatePurchaseRequestDto };

    if (updatePurchaseRequestDto.status) {
      const handler = this.stateHandlerFactory.getHandlerAndValidateTransition(
        purchaseRequest.status,
        updatePurchaseRequestDto.status,
      );

      const context: StateContextInterface = {
        purchaseRequest,
        userId: new Types.ObjectId(userId),
        targetStatus: updatePurchaseRequestDto.status,
      };

      // Handler valida reglas de negocio (LANZA ERROR si no pasa)
      await handler.validate(context);

      // Handler genera UpdateQuery
      updateQuery = await handler.handle(context);
    }

    const updated = Object.assign(purchaseRequest, updateQuery);

    const modifiedFields = purchaseRequest.modifiedPaths();

    await updated.save();

    if (modifiedFields.includes('status') && updated.status === PurchaseRequestStatus.approved) {
      this.jobsService.dispatch(JobType.PURCHASE_REQUEST_APPROVED, {
        purchaseRequestId: id,
        status: updated.status,
        userId,
      });
    }

    return updated;
  }

  /**
   * Permanently delete a service or product when it was created in a purchase order
   * @param id - The product or service ID
   * @param itemType - The type of the product or service
   * @returns The deleted product or service
   */
  async deleteProductOrService(id: string, itemType: string) {
    try {
      if (!id || !Types.ObjectId.isValid(id)) {
        throw new HttpException('Invalid ID format', HttpStatus.BAD_REQUEST);
      }

      if (
        !itemType ||
        (itemType !== PurchaseItemType.product && itemType !== PurchaseItemType.service)
      ) {
        throw new HttpException(
          'Item type is required and must be product or service',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (itemType === PurchaseItemType.product) {
        return this.productService.remove(id);
      } else if (itemType === PurchaseItemType.service) {
        return this.serviceService.remove(id);
      }
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Delete a purchase request (soft delete)
   * @param id - The request ID
   * @returns The deleted purchase request
   */
  async delete(id: string): Promise<PurchaseRequest> {
    try {
      const purchaseRequest = await this.purchaseRequestModel.findById(id).lean();

      if (!purchaseRequest) {
        throw new HttpException('Purchase request not found', HttpStatus.NOT_FOUND);
      }

      if (purchaseRequest.status === PurchaseRequestStatus.approved) {
        throw new HttpException('Purchase request already approved', HttpStatus.BAD_REQUEST);
      }

      if (purchaseRequest.status === PurchaseRequestStatus.cancelled) {
        throw new HttpException('Purchase request already cancelled', HttpStatus.BAD_REQUEST);
      }

      if (purchaseRequest.status === PurchaseRequestStatus.closed) {
        throw new HttpException('Purchase request already closed', HttpStatus.BAD_REQUEST);
      }

      if (purchaseRequest.status === PurchaseRequestStatus.rejected) {
        throw new HttpException('Purchase request already rejected', HttpStatus.BAD_REQUEST);
      }

      return this.purchaseRequestModel.findByIdAndUpdate(
        id,
        { status: PurchaseRequestStatus.cancelled, deletedAt: new Date().toISOString() },
        { new: true },
      );
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
