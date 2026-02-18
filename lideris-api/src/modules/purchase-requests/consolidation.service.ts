import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConsolidationFilterDto } from '@shared/dtos/purchase-request/consolidation.dto';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { SupplierCategory } from '@shared/schemas/category-supplier.schema';
import { Product } from '@shared/schemas/product.schema';
import { PurchaseRequest, PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { Service } from '@shared/schemas/service.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import { DateTime } from 'luxon';
import { Department, DepartmentDocument } from '@shared/schemas/deparment.schema';
import { Area, AreaDocument } from '@shared/schemas/area.schema';
import { ApiProperty } from '@nestjs/swagger';
import { PrePurchaseOrder } from '@shared/schemas/pre-purchase-order.schema';
import { PrePurchaseOrderStatus } from '@shared/enum/pre-purchase-order.enum';
import { LevelOfPriority } from '@shared/enum/generic.enum';
import { ObjectId } from 'mongodb';

import { ConsolidationFilterSchema } from './joiValidation';

export interface ConsolidatedCategory {
  _id: string;
  name: string;
}

export interface ConsolidationGroup {
  category: ConsolidatedCategory;
  purchaseRequests: PurchaseRequestDocument[];
  totalPurchaseRequestsInGroup: number;
}

export interface PurchaseRequestSummary {
  _id: string;
  code: string;
  status: string;
  requestBy: any;
  department: any;
  items: ItemSummary[];
}

export interface ItemSummary {
  _id: string;
  type: string;
  resourceName: string;
  quantity: number;
}

export class CreateConsolidatedPreOrderDto {
  @ApiProperty({
    type: [String],
    required: true,
    description: 'Array of purchase request IDs',
  })
  purchaseRequestIds: string[];

  @ApiProperty({
    type: String,
    required: true,
    description: 'Buying auxiliary ID',
  })
  buyingAuxiliaryId: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Notes',
  })
  notes?: string;
}

@Injectable()
export class ConsolidationService {
  private readonly logger = new Logger(ConsolidationService.name);

  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequest>,
    @InjectModel(Service.name)
    private serviceModel: Model<Service>,
    @InjectModel(Product.name)
    private productModel: Model<Product>,
    @InjectModel(SupplierCategory.name)
    private supplierCategoryModel: Model<SupplierCategory>,
    @InjectModel(Department.name)
    private departmentModel: Model<DepartmentDocument>,
    @InjectModel(Area.name)
    private areaModel: Model<AreaDocument>,
  ) {}

  private async buildConsolidationQuery(
    companyId: string,
    filters: ConsolidationFilterDto,
  ): Promise<FilterQuery<PurchaseRequestDocument>> {
    const validatedFilters = ConsolidationFilterSchema.validate(filters);

    if (validatedFilters.error) {
      throw new HttpException(validatedFilters.error.message, HttpStatus.BAD_REQUEST);
    }

    const query: FilterQuery<PurchaseRequestDocument> = {
      companyId,
      deletedAt: null,
      items: {
        $elemMatch: {
          $or: [{ idProduct: { $exists: true } }, { idService: { $exists: true } }],
        },
      },
    };

    // Date filters
    if (filters.startDate) {
      const startDate = this.sanitizeDateStringWithLuxon(filters.startDate);
      const startOfDay = this.getStartOfDay(startDate);

      this.logger.log(`Start date: ${startOfDay.toISOString()}`);
      query.createdAt = query.createdAt || {};
      query.createdAt.$gte = startOfDay;
    }

    if (filters.endDate) {
      const endDate = this.sanitizeDateStringWithLuxon(filters.endDate);
      const endOfDay = this.getEndOfDay(endDate);

      this.logger.log(`End date: ${endOfDay.toISOString()}`);
      query.createdAt = query.createdAt || {};
      query.createdAt.$lte = endOfDay;
    }

    // Status filters
    if (filters.status && filters.status.length > 0) {
      query.status = { $in: filters.status };
    } else {
      query.status = { $in: ['new', 'onReview', 'correction'] };
    }

    // Department filters
    if (filters.departmentId && filters.departmentId.length > 0) {
      const departmentId = new Types.ObjectId(filters.departmentId);
      const departments = await this.departmentModel
        .exists({
          _id: departmentId,
        })
        .lean();

      if (!departments) {
        throw new HttpException(
          `DEPARTMENTS_NOT_FOUND: ${filters.departmentId}`,
          HttpStatus.NOT_FOUND,
        );
      }

      query.department = {
        _id: departmentId,
      };
    }

    // Area filters
    if (filters.areaId && filters.areaId.length > 0) {
      const areas = await this.areaModel
        .exists({
          _id: new Types.ObjectId(filters.areaId),
        })
        .lean();

      if (!areas) {
        throw new HttpException(`AREAS_NOT_FOUND: ${filters.areaId}`, HttpStatus.NOT_FOUND);
      }

      query.area = {
        _id: new Types.ObjectId(filters.areaId),
      };
    }

    // Priority filters
    if (filters.priority) {
      query.priority = filters.priority;
    }

    return query;
  }

  private filterItemsByType(items: any[], itemTypes?: PurchaseItemType[]): any[] {
    if (!itemTypes || itemTypes.length === 0) {
      return items;
    }

    return items.filter((item) => itemTypes.includes(item.type));
  }

  private filterRequestsByCategories(enrichedRequests: any[], categoryIds?: string[]): any[] {
    if (!categoryIds || categoryIds.length === 0) {
      return enrichedRequests;
    }

    return enrichedRequests.filter((request) => {
      return request.allCategoryIds.some((catId) => categoryIds.includes(catId.toString()));
    });
  }

  async identifyConsolidationOpportunities(
    companyId: string,
    filters: ConsolidationFilterDto,
  ): Promise<{
    consolidationGroups: ConsolidationGroup[];
    summary: {
      totalGroups: number;
      totalPurchaseRequests: number;
      groupsWithMultipleRequests: number;
      appliedFilters: ConsolidationFilterDto;
    };
  }> {
    try {
      const query = await this.buildConsolidationQuery(companyId, filters);

      const purchaseRequests = await this.purchaseRequestModel
        .find(query, {
          updatedAt: 0,
          __v: 0,
        })
        .lean();

      if (purchaseRequests.length === 0) {
        return {
          consolidationGroups: [],
          summary: {
            totalGroups: 0,
            totalPurchaseRequests: 0,
            groupsWithMultipleRequests: 0,
            appliedFilters: filters,
          },
        };
      }

      // enrich purchase requests with categories
      let enrichedRequests = await Promise.all(
        purchaseRequests.map((pr: PurchaseRequestDocument) =>
          this.enrichPurchaseRequestWithCategories(pr, [filters.itemType as PurchaseItemType]),
        ),
      );

      if (filters.categorySupplierId && filters.categorySupplierId.length > 0) {
        enrichedRequests = this.filterRequestsByCategories(
          enrichedRequests,
          filters.categorySupplierId,
        );
      }

      if (enrichedRequests.length === 0) {
        return {
          consolidationGroups: [],
          summary: {
            totalGroups: 0,
            totalPurchaseRequests: 0,
            groupsWithMultipleRequests: 0,
            appliedFilters: filters,
          },
        };
      }

      // group by single category
      const groupedByCategories = this.groupBySingleCategory(
        enrichedRequests,
        filters.categorySupplierId,
      );

      // build consolidation groups
      const consolidationGroups = await Promise.all(
        Array.from(groupedByCategories.entries()).map(([categoryId, requests]) =>
          this.buildConsolidationGroup(categoryId, requests),
        ),
      );

      // sort by number of requests (highest first)
      consolidationGroups.sort(
        (a, b) => b.totalPurchaseRequestsInGroup - a.totalPurchaseRequestsInGroup,
      );

      return {
        consolidationGroups,
        summary: {
          totalGroups: consolidationGroups.length,
          totalPurchaseRequests: purchaseRequests.length,
          groupsWithMultipleRequests: consolidationGroups.filter(
            (g) => g.totalPurchaseRequestsInGroup > 1,
          ).length,
          appliedFilters: filters,
        },
      };
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async enrichPurchaseRequestWithCategories(
    purchaseRequest: PurchaseRequestDocument,
    itemTypes?: PurchaseItemType[],
  ) {
    let items = purchaseRequest.items;

    // filter items by type if specified
    if (itemTypes && itemTypes.length > 0) {
      items = this.filterItemsByType(items, itemTypes);
    }

    const itemsWithDetails = await Promise.all(
      items.map(async (item) => {
        const resourceId = item.idProduct || item.idService;
        let resource;

        if (item.type === 'service') {
          resource = await this.serviceModel
            .findById(resourceId)
            .select('categorySupplierIds name')
            .lean();
        } else {
          resource = await this.productModel
            .findById(resourceId)
            .select('categorySupplierIds name')
            .lean();
        }

        return {
          _id: item._id,
          type: item.type,
          resourceId: resourceId,
          resourceName: resource?.name || 'Unknown',
          quantity: item.quantity || 1,
          categorySupplierIds: resource?.categorySupplierIds || [],
        };
      }),
    );

    return {
      ...purchaseRequest,
      items: itemsWithDetails,
      allCategoryIds: Array.from(
        new Set(
          itemsWithDetails.flatMap((item) => item.categorySupplierIds.map((c) => c.toString())),
        ),
      ),
    };
  }

  private groupBySingleCategory(
    enrichedRequests: any[],
    filterCategoryIds?: string[],
  ): Map<string, any[]> {
    const groupMap = new Map<string, any[]>();

    for (const request of enrichedRequests) {
      // for each category of the request, add it to that group
      for (const categoryId of request.allCategoryIds) {
        if (filterCategoryIds && filterCategoryIds.length > 0) {
          if (!filterCategoryIds.includes(categoryId.toString())) {
            continue;
          }
        }

        if (!groupMap.has(categoryId)) {
          groupMap.set(categoryId, []);
        }

        // check if this request is already in this group
        const alreadyInGroup = groupMap.get(categoryId)!.some((r) => r._id === request._id);

        if (!alreadyInGroup) {
          groupMap.get(categoryId)!.push(request);
        }
      }
    }

    return groupMap;
  }

  private async buildConsolidationGroup(
    categoryId: string,
    requests: any[],
  ): Promise<ConsolidationGroup> {
    // Obtener la categoría
    const supplierCategory = await this.supplierCategoryModel
      .findById(categoryId)
      .select('_id name')
      .lean();

    if (!supplierCategory) {
      throw new HttpException('Supplier category not found', HttpStatus.NOT_FOUND);
    }

    const category: ConsolidatedCategory = {
      _id: supplierCategory._id.toString(),
      name: supplierCategory.name,
    };

    const purchaseRequests = requests.map((pr) => pr);

    return {
      category,
      purchaseRequests,
      totalPurchaseRequestsInGroup: requests.length,
    };
  }

  private sanitizeDateStringWithLuxon(dateString: string): Date {
    if (!dateString) {
      return null;
    }

    try {
      const dt = DateTime.fromISO(dateString, { zone: 'UTC' });

      if (!dt.isValid) {
        throw new Error(`Invalid date format: "${dateString}"`);
      }

      this.logger.debug(`Parsed date: ${dateString} -> ${dt.toISO()}`);

      return dt.toJSDate();
    } catch (error) {
      this.logger.error(`Error parsing date: ${dateString}`, error);
      throw new HttpException(
        `Invalid date format: "${dateString}". Please use YYYY-MM-DD format (e.g., 2025-10-31)`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  private getStartOfDay(date: Date): Date {
    return DateTime.fromJSDate(date, { zone: 'UTC' }).startOf('day').toJSDate();
  }

  private getEndOfDay(date: Date): Date {
    return DateTime.fromJSDate(date, { zone: 'UTC' }).endOf('day').toJSDate();
  }

  async createConsolidatedPreOrder(
    companyId: string,
    createConsolidatedPreOrderDto: CreateConsolidatedPreOrderDto,
  ) {
    try {
      if (createConsolidatedPreOrderDto.purchaseRequestIds.length === 0) {
        throw new HttpException(
          'At least one purchase request is required',
          HttpStatus.BAD_REQUEST,
        );
      }

      const purchaseRequests = await this.purchaseRequestModel
        .find({ _id: { $in: createConsolidatedPreOrderDto.purchaseRequestIds }, companyId })
        .lean();

      if (purchaseRequests.length === 0) {
        throw new HttpException('No purchase requests found', HttpStatus.NOT_FOUND);
      }

      console.log('PURCHASE REQUESTS ->', purchaseRequests);

      // Enriquecer requests
      const enrichedRequests = await Promise.all(
        purchaseRequests.map((pr: PurchaseRequestDocument) =>
          this.enrichPurchaseRequestWithCategories(pr),
        ),
      );

      // Consolidar items (agrupar por producto/servicio y sumar cantidades)
      const itemMap = new Map<string, any>();

      for (const request of enrichedRequests) {
        for (const item of request.items) {
          const key = `${item.resourceId}`;

          if (itemMap.has(key)) {
            // Item ya existe, sumar cantidad
            itemMap.get(key).quantity += item.quantity;
            itemMap.get(key).sourcePRs.push(request._id);
          } else {
            // Nuevo item
            itemMap.set(key, {
              type: item.type,
              resourceId: item.resourceId,
              resourceName: item.resourceName,
              quantity: item.quantity,
              sourcePRs: [request._id],
            });
          }
        }
      }

      // Construir pre-orden consolidada
      const consolidatedItems = Array.from(itemMap.values());

      const preOrder = {
        status: 'draft',
        sourcePurchaseRequestIds: createConsolidatedPreOrderDto.purchaseRequestIds,
        consolidatedItems,
        totalItems: consolidatedItems.length,
        totalQuantity: consolidatedItems.reduce((sum, item) => sum + item.quantity, 0),
        buyingAuxiliaryId: createConsolidatedPreOrderDto.buyingAuxiliaryId,
        notes:
          createConsolidatedPreOrderDto.notes ||
          `Consolidated pre-order from ${createConsolidatedPreOrderDto.purchaseRequestIds.length} purchase requests`,
        createdAt: new Date(),
      };

      const preOrderToSave /* : PrePurchaseOrder */ = {
        purchaseRequestsIds: createConsolidatedPreOrderDto.purchaseRequestIds.map(
          (id) => new Types.ObjectId(id),
        ),
        companyId: new Types.ObjectId(companyId),
        areaIds: purchaseRequests.map((pr) => pr.area),
        departmentIds: purchaseRequests.map((pr) => pr.department),
        title: 'Consolidated Pre-Order',
        description: 'Consolidated pre-order from purchase requests',
        userResponsibleIds: purchaseRequests.map((pr) => pr.requestBy),
        items: [],
        approvalsBy: [],
        requestByIds: purchaseRequests.map((pr) => pr.requestBy),
        evidences: [],
        priority: LevelOfPriority.low,
        status: PrePurchaseOrderStatus.NOT_QUOTED,
        quotationIds: [],
        history: [],
        documentUrls: [],
        hasQuotationIncomplete: false,
        wasConsolidated: true,
      };

      // return preOrder;
      return preOrderToSave;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
