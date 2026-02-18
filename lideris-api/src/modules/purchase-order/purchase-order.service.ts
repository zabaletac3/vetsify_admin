import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { CreatePurchaseOrderDto } from '@shared/dtos/purchase-order/create-purchase-order.dto';
import PaginationPurchaseOrderDto from '@shared/dtos/purchase-order/pagination-purchase-order.dto';
import { BussinessAdvisor, PurchaseOrder } from '@shared/schemas/purchase-order.schema';
import { Model, PopulateOptions, Types, UpdateQuery } from 'mongoose';
import { DateTime } from 'luxon';
import { UpdatePurchaseOrderDto } from '@shared/dtos/purchase-order/update-purchase-order.dto';
import { Company } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { SupplierStatus } from '@shared/enum/supplier.enum';
import { Notes } from '@shared/schemas/notes.schema';
import { User } from '@shared/schemas/user.schema';
import { Product } from '@shared/schemas/product.schema';
import { Service } from '@shared/schemas/service.schema';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import { Position } from '@shared/schemas/position.schema';
import { Role } from '@shared/schemas/role.schema';
import { PurchaseWorkflowHistory } from '@shared/schemas/purchase-work-flow-history.schema';
import {
  IPurchaseItem,
  IPurchaseRequest,
} from '@shared/interfaces/interface-schemas/purchase-request-populate.interface';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { PurchaseOrderByIdDto } from '@shared/dtos/purchase-order/purchase-order-by-id.dto';
import { SubPaginationPurchaseOrderDto } from '@shared/dtos/purchase-order/sub-pagination-purchase-order.dto';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';
import {
  PurchaseOrderItemStatus,
  PurchaseOrderReceptionType,
  PurchaseOrderStatus,
} from '@shared/enum/purchase-order.enum';
import {
  PurchaseOrderSummary,
  StatusCount,
} from '@shared/interfaces/purchase-order-summary.interface';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import { CreateReceptionPurchaseOrderDto } from '@shared/dtos/purchase-order/create-reception-purchase-order.dto';
import { ConfirmDeliveryReceptionDto } from '@shared/dtos/purchase-order/confirm-delivery-reception.dto';
import { AddDelayCommunicationDto } from '@shared/dtos/purchase-order/add-delay-communication.dto';
import { DelayCommunicationResponseDto } from '@shared/dtos/purchase-order/delay-communication-response.dto';
import { SupplierReviewRequestDto } from '@shared/dtos/purchase-order/supplier-review-request.dto';
import { CommunicationMedium } from '@shared/enum/communication-medium.enum';
import { Document } from '@shared/schemas/document.schema';
import { Quotation } from '@shared/schemas/quotation.schema';
import { PurchaseOrderMetricsDto } from '@shared/dtos/purchase-order/purchase-order-metrics.dto';
import {
  PurchaseOrderMetricsResponseDto,
  StatusMetricsDto,
  DailyHistoryDto,
} from '@shared/dtos/purchase-order/purchase-order-metrics-response.dto';

import { NotificationsService } from '../notifications/notifications.service';

/**
 * Mapeo de estados de órdenes de compra para el resumen
 * @description Convierte los estados específicos de órdenes de compra a categorías de resumen
 * para facilitar la visualización y análisis de datos
 */
const SUMMARY_STATUS_MAP: Record<PurchaseOrderStatus, keyof Omit<PurchaseOrderSummary, 'total'>> = {
  [PurchaseOrderStatus.new]: 'new',
  [PurchaseOrderStatus.delayed]: 'delayed',
  [PurchaseOrderStatus.readyForApproval]: 'readyForApproval',
  [PurchaseOrderStatus.rejected]: 'rejected',
  [PurchaseOrderStatus.onReview]: 'new', // Mapear a new para el summary
  [PurchaseOrderStatus.received]: 'new', // Mapear a new para el summary
  [PurchaseOrderStatus.delivered]: 'new', // Mapear a new para el summary
  [PurchaseOrderStatus.cancelled]: 'rejected', // Mapear a rejected para el summary
  [PurchaseOrderStatus.approved]: 'readyForApproval', // Mapear a readyForApproval para el summary
  [PurchaseOrderStatus.partiallyReceived]: 'readyForApproval', // Mapear a new para el summary
  [PurchaseOrderStatus.draft]: 'new', // Mapear a new para el summary
  [PurchaseOrderStatus.gestioned]: 'new', // Mapear a new para el summary
};

@Injectable()
export class PurchaseOrderService {
  private readonly logger = new Logger(PurchaseOrderService.name);
  constructor(
    @InjectModel(PurchaseOrder.name)
    private purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequest>,
    @InjectModel(Supplier.name)
    private supplierModel: Model<Supplier>,
    private readonly eventEmitter: EventEmitter2,
    private readonly notificationsService: NotificationsService,
  ) {}

  public populatedPurchaseOrder: PopulateOptions[] = [
    {
      path: 'companyId',
      model: Company.name,
      select: 'name logo',
    },
    {
      path: 'purchaseRequestId',
      model: PurchaseRequest.name,
      populate: [
        {
          path: 'department',
          model: Department.name,
        },
      ],
    },
    {
      path: 'documentUrls',
      model: 'Document',
      options: {
        sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
      },
    },
    {
      path: 'paymentSupportDocuments',
      model: 'Document',
      options: {
        sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
      },
    },
    {
      path: 'notes',
      model: Notes.name,
      populate: {
        path: 'createdBy',
        model: User.name,
        select: 'fullName ',
      },
    },
    {
      path: 'createdBy',
      model: User.name,
      select: 'fullName role position',
      populate: [
        {
          path: 'role',
          model: Role.name,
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
  ];

  /**
   * Creates a new purchase order
   * @param createPurchaseOrderDto - The DTO containing purchase order data
   * @returns Promise containing the created purchase order
   * @throws HttpException if creation fails
   */
  async create(
    createPurchaseOrderDto: CreatePurchaseOrderDto,
    userId?: string,
  ): Promise<PurchaseOrder> {
    try {
      const createdPurchaseOrder = new this.purchaseOrderModel(createPurchaseOrderDto);

      const savedPurchaseOrder = await createdPurchaseOrder.save();

      // Emit event for purchase order creation
      if (userId) {
        this.eventEmitter.emit('purchase-order-history', {
          entityId: savedPurchaseOrder._id,
          entityType: HistoryEntityType.PURCHASE_ORDER,
          userId: new Types.ObjectId(userId),
          type: HistoryType.NEW,
          status: HistoryStatus.SUCCESS,
          event: 'PURCHASE_ORDER_CREATED',
        });
      }

      return savedPurchaseOrder;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Creates purchase orders based on a purchase request, grouping items by department and category
   * @param purchaseRequestId - The ID of the purchase request to process
   * @param userId - The ID of the user creating the purchase order
   * @returns Promise<void> - Marks the purchase request as processed
   * @throws NotFoundException if purchase request is not found
   * @throws HttpException if purchase request is not approved, already processed, or creation fails
   */
  async createByPurchaseRequest(purchaseRequestId: string, userId: string): Promise<void> {
    try {
      const purchaseRequest = await this.purchaseRequestModel
        .findById(purchaseRequestId)
        .populate([
          {
            path: 'items.idProduct',
            model: Product.name,
          },
          {
            path: 'items.idService',
            model: Service.name,
          },
        ])
        .lean<IPurchaseRequest>();

      if (!purchaseRequest) {
        throw new NotFoundException('Purchase Request not found');
      }

      if (purchaseRequest.status !== PurchaseRequestStatus.approved) {
        throw new HttpException('Purchase Request is not approved', HttpStatus.BAD_REQUEST);
      }

      if (purchaseRequest.orderCreated) {
        throw new HttpException(
          'Purchase Request already has a purchase order',
          HttpStatus.BAD_REQUEST,
        );
      }

      const { items, company, priority } = purchaseRequest;

      const groupedItems = new Map<
        string,
        { departmentId: string; categoryId: string; items: IPurchaseItem[] }
      >();

      for (const item of items) {
        let departmentId: string;
        let categoryId: string;

        if (item.idProduct && typeof item.idProduct === 'object') {
          departmentId = item.idProduct.departmentId?.toString();
          categoryId = item.idProduct.categoryId?.toString();
        } else if (item.idService && typeof item.idService === 'object') {
          departmentId = item.idService.departmentId?.toString();
          categoryId = item.idService.categoryServiceId?.toString();
        } else {
          throw new HttpException(
            'Item must reference a valid product or service',
            HttpStatus.BAD_REQUEST,
          );
        }

        const key = `${departmentId}-${categoryId}`;

        if (!groupedItems.has(key)) {
          groupedItems.set(key, {
            departmentId,
            categoryId,
            items: [],
          });
        }

        groupedItems.get(key).items.push(item);
      }

      const createdOrders: PurchaseOrder[] = [];

      for (const group of groupedItems.values()) {
        const purchaseOrder = new this.purchaseOrderModel({
          companyId: company,
          purchaseRequestId: purchaseRequest._id,
          items: group.items,
          priority,
          orderDate: new Date(),
          createdBy: new Types.ObjectId(userId),
          responsibleDepartment: group.departmentId,
        });

        const saved = await purchaseOrder.save();

        if (!saved) {
          throw new HttpException(
            'Error creating grouped purchase order',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }

        // Emit event for grouped purchase order creation
        this.eventEmitter.emit('purchase-order-history', {
          entityId: saved._id,
          entityType: HistoryEntityType.PURCHASE_ORDER,
          userId: new Types.ObjectId(userId),
          type: HistoryType.NEW,
          status: HistoryStatus.SUCCESS,
          event: 'PURCHASE_ORDER_CREATED_FROM_REQUEST',
        });

        createdOrders.push(saved);
      }

      const purchaseOrder = new this.purchaseOrderModel({
        companyId: company,
        purchaseRequestId: purchaseRequest._id,
        items,
        priority,
        orderDate: new Date(),
      });

      if (userId) {
        purchaseOrder.createdBy = new Types.ObjectId(userId);
      } else {
        throw new HttpException('User token not found', HttpStatus.UNAUTHORIZED);
      }

      /*const purchaseOrderSaved = await purchaseOrder.save();

      if (!purchaseOrderSaved) {
        throw new HttpException('Error creating purchase order', HttpStatus.BAD_REQUEST);
      }*/

      await this.purchaseRequestModel.findByIdAndUpdate(purchaseRequestId, {
        $set: {
          orderCreated: true,
        },
      });

      //return purchaseOrderSaved;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves all purchase orders with pagination and filtering options
   * @param paginationDto - The DTO containing pagination parameters and filters
   * @returns Promise containing an array of purchase orders
   * @throws NotFoundException if no purchase orders are found
   * @throws HttpException if query fails
   */
  async findAll(
    paginationDto: PaginationPurchaseOrderDto,
    abacFilters: AbacFilter,
  ): Promise<PaginationResponseDto<PurchaseOrder>> {
    try {
      const {
        skip = 0,
        limit = 10,
        status,
        date,
        serial,
        selectedSupplierId,
        createdBy,
        responsibleDepartment,
        priority,
        companyId,
        isDelivered,
        areaId,
        startDate,
        endDate,
      } = paginationDto;

      const filter: Record<string, any> = {
        deletedAt: null,
        ...abacFilters,
      };

      // Mapeo de filtros con sus transformaciones
      const filterMappings = {
        status: (value: any) => value,
        priority: (value: any) => value,
        companyId: (value: any) => (value ? new Types.ObjectId(value) : undefined),
        isDelivered: (value: any) => (value !== undefined ? value : undefined),
        serial: (value: any) => (value ? { $regex: value, $options: 'i' } : undefined),
        selectedSupplierId: (value: any) => (value ? new Types.ObjectId(value) : undefined),
        createdBy: (value: any) => (value ? new Types.ObjectId(value) : undefined),
        areaId: (value: any) => (value ? new Types.ObjectId(value) : undefined),
        responsibleDepartment: (value: any) => (value ? new Types.ObjectId(value) : undefined),
        startDate: (value: any) => undefined,
        endDate: (value: any) => undefined,
        date: (value: any) =>
          value
            ? {
                $gte: DateTime.fromISO(value, { zone: 'utc' }).startOf('day').toJSDate(),
                $lte: DateTime.fromISO(value, { zone: 'utc' }).endOf('day').toJSDate(),
              }
            : undefined,
      };

      Object.entries({
        status,
        priority,
        isDelivered,
        serial,
        selectedSupplierId,
        companyId,
        createdBy,
        responsibleDepartment,
        date,
        areaId,
        startDate,
        endDate,
      }).forEach(([key, value]) => {
        const transformedValue = filterMappings[key](value);

        if (transformedValue !== undefined) {
          filter[key === 'date' ? 'createdAt' : key] = transformedValue;
        }
      });

      if (!date && (startDate || endDate)) {
        if (startDate && endDate) {
          filter.createdAt = {
            $gte: DateTime.fromISO(startDate, { zone: 'utc' }).startOf('day').toJSDate(),
            $lte: DateTime.fromISO(endDate, { zone: 'utc' }).endOf('day').toJSDate(),
          };
        } else if (startDate) {
          filter.createdAt = {
            $gte: DateTime.fromISO(startDate, { zone: 'utc' }).startOf('day').toJSDate(),
          };
        } else if (endDate) {
          filter.createdAt = {
            $lte: DateTime.fromISO(endDate, { zone: 'utc' }).endOf('day').toJSDate(),
          };
        }
      }

      const [purchaseOrders, total] = await Promise.all([
        this.purchaseOrderModel
          .find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate(this.populatedPurchaseOrder)
          .lean(),
        this.purchaseOrderModel.countDocuments(filter),
      ]);

      if (!purchaseOrders) {
        throw new NotFoundException('No purchase orders found');
      }

      const paginatedPurchaseOrders = paginateDataUtil(purchaseOrders, total, paginationDto);

      return paginatedPurchaseOrders;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets a sophisticated summary of purchase orders by status for a specific company
   * @param companyId - The ID of the company
   * @param abacFilters - ABAC filters to apply
   * @returns Promise containing the summary with counts by status
   * @throws HttpException if query fails
   */
  async getSummary(abacFilters: AbacFilter): Promise<PurchaseOrderSummary> {
    try {
      const baseFilter = this.buildBaseFilter(abacFilters);
      const pipeline = this.buildSummaryPipeline(baseFilter);
      const results = await this.purchaseOrderModel.aggregate<StatusCount>(pipeline);

      return this.processSummaryResults(results);
    } catch (error) {
      this.logger.error(`Error getting purchase order summary: ${error.message}`, error.stack);
      throw new HttpException(
        'Error retrieving purchase order summary',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Obtiene métricas detalladas de órdenes de compra con filtros por fechas, estados, departamentos y áreas
   * @param purchaseOrderMetricsDto - DTO con los filtros de métricas
   * @param abacFilters - Filtros ABAC
   * @returns Promise con las métricas de órdenes de compra
   * @throws HttpException si hay error en la consulta
   */
  async getPurchaseOrderMetrics(
    purchaseOrderMetricsDto: PurchaseOrderMetricsDto,
    abacFilters: AbacFilter,
  ): Promise<PurchaseOrderMetricsResponseDto> {
    try {
      const baseFilter = this.buildBaseFilter(abacFilters);
      const now = DateTime.now();

      // Procesar fechas
      const dateInit = purchaseOrderMetricsDto?.startDate
        ? DateTime.fromISO(purchaseOrderMetricsDto.startDate.toString())
        : now.startOf('month');

      const dateEnd = purchaseOrderMetricsDto?.endDate
        ? DateTime.fromISO(purchaseOrderMetricsDto.endDate.toString())
        : now.endOf('month');

      if (!dateInit.isValid || !dateEnd.isValid) {
        throw new HttpException('Formato de fecha inválido', HttpStatus.BAD_REQUEST);
      }

      if (dateInit > dateEnd) {
        throw new HttpException(
          'La fecha de inicio no puede ser posterior a la fecha de fin',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Construir filtros adicionales
      const additionalFilters: Record<string, any> = {};

      // Filtro por fechas
      additionalFilters.orderDate = {
        $gte: dateInit.startOf('day').toJSDate(),
        $lte: dateEnd.endOf('day').toJSDate(),
      };

      // Filtro por departamento
      if (purchaseOrderMetricsDto.departmentId) {
        additionalFilters.responsibleDepartment = new Types.ObjectId(
          purchaseOrderMetricsDto.departmentId,
        );
      }

      // Filtro por área
      if (purchaseOrderMetricsDto.areaId) {
        additionalFilters.areaId = new Types.ObjectId(purchaseOrderMetricsDto.areaId);
      }

      // Filtro por estado
      if (purchaseOrderMetricsDto.status) {
        additionalFilters.status = purchaseOrderMetricsDto.status;
      }

      // Combinar todos los filtros
      const finalFilter = { ...baseFilter, ...additionalFilters };

      // Pipeline de agregación para obtener métricas generales
      const metricsPipeline = [
        { $match: finalFilter },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: { $ifNull: ['$totalAmount', 0] } },
          },
        },
        {
          $group: {
            _id: null,
            statusMetrics: {
              $push: {
                status: '$_id',
                count: '$count',
                totalAmount: '$totalAmount',
              },
            },
            totalOrders: { $sum: '$count' },
            totalAmount: { $sum: '$totalAmount' },
          },
        },
      ];

      // Pipeline de agregación para obtener historial diario
      const dailyHistoryPipeline = [
        { $match: finalFilter },
        {
          $group: {
            _id: {
              date: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$orderDate',
                },
              },
              status: '$status',
            },
            count: { $sum: 1 },
            totalAmount: { $sum: { $ifNull: ['$totalAmount', 0] } },
          },
        },
        {
          $group: {
            _id: '$_id.date',
            statusData: {
              $push: {
                status: '$_id.status',
                count: '$count',
                totalAmount: '$totalAmount',
              },
            },
            dailyOrdersCount: { $sum: '$count' },
            dailyTotalAmount: { $sum: '$totalAmount' },
          },
        },
        {
          $sort: { _id: 1 as const },
        },
      ];

      // Ejecutar ambos pipelines en paralelo
      const [metricsResult, dailyHistoryResult] = await Promise.all([
        this.purchaseOrderModel.aggregate(metricsPipeline),
        this.purchaseOrderModel.aggregate(dailyHistoryPipeline),
      ]);

      // Procesar resultados de métricas generales
      const statusMetrics: Record<PurchaseOrderStatus, StatusMetricsDto> = {} as Record<
        PurchaseOrderStatus,
        StatusMetricsDto
      >;
      let totalOrders = 0;
      let totalAmount = 0;

      if (metricsResult.length > 0) {
        totalOrders = metricsResult[0].totalOrders;
        totalAmount = metricsResult[0].totalAmount;

        // Inicializar todos los estados con valores por defecto
        Object.values(PurchaseOrderStatus).forEach((status) => {
          statusMetrics[status] = {
            count: 0,
            totalAmount: 0,
            percentage: 0,
          };
        });

        // Llenar con datos reales
        metricsResult[0].statusMetrics.forEach((metric: any) => {
          if (metric.status) {
            const percentage = totalOrders > 0 ? (metric.count / totalOrders) * 100 : 0;

            statusMetrics[metric.status] = {
              count: metric.count,
              totalAmount: metric.totalAmount,
              percentage: Math.round(percentage * 100) / 100,
            };
          }
        });
      }

      // Procesar historial diario
      const dailyHistory: DailyHistoryDto[] = dailyHistoryResult.map((dayData: any) => {
        // Inicializar contadores por estado
        const statusCounts: Record<PurchaseOrderStatus, number> = {} as Record<
          PurchaseOrderStatus,
          number
        >;
        const statusAmounts: Record<PurchaseOrderStatus, number> = {} as Record<
          PurchaseOrderStatus,
          number
        >;

        // Inicializar todos los estados con 0
        Object.values(PurchaseOrderStatus).forEach((status) => {
          statusCounts[status] = 0;
          statusAmounts[status] = 0;
        });

        // Llenar con datos reales del día
        dayData.statusData.forEach((statusData: any) => {
          if (statusData.status) {
            statusCounts[statusData.status] = statusData.count;
            statusAmounts[statusData.status] = statusData.totalAmount;
          }
        });

        return {
          date: new Date(dayData._id),
          ordersCount: dayData.dailyOrdersCount,
          totalAmount: dayData.dailyTotalAmount,
          statusCounts,
          statusAmounts,
        };
      });

      // Generar días faltantes en el rango con valores en 0
      const completeDailyHistory = this.generateCompleteDailyHistory(
        dateInit,
        dateEnd,
        dailyHistory,
      );

      return {
        startDate: dateInit.startOf('day').toJSDate(),
        endDate: dateEnd.endOf('day').toJSDate(),
        totalOrders,
        totalAmount,
        statusMetrics,
        dailyHistory: completeDailyHistory,
        departmentId: purchaseOrderMetricsDto.departmentId,
        areaId: purchaseOrderMetricsDto.areaId,
      };
    } catch (e) {
      this.logger.error(`Error obteniendo métricas de órdenes de compra: ${e.message}`, e.stack);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Genera un historial diario completo llenando los días faltantes con valores en 0
   * @param startDate - Fecha de inicio del período
   * @param endDate - Fecha de fin del período
   * @param existingHistory - Historial existente con datos reales
   * @returns Historial diario completo
   */
  private generateCompleteDailyHistory(
    startDate: DateTime,
    endDate: DateTime,
    existingHistory: DailyHistoryDto[],
  ): DailyHistoryDto[] {
    const completeHistory: DailyHistoryDto[] = [];
    const existingDates = new Set(
      existingHistory.map((day) => day.date.toISOString().split('T')[0]),
    );

    let currentDate = startDate.startOf('day');
    const endDateTime = endDate.endOf('day');

    while (currentDate <= endDateTime) {
      const dateString = currentDate.toISODate();

      if (existingDates.has(dateString)) {
        // Usar datos existentes
        const existingDay = existingHistory.find(
          (day) => day.date.toISOString().split('T')[0] === dateString,
        );

        if (existingDay) {
          completeHistory.push(existingDay);
        }
      } else {
        // Crear día con valores en 0
        const statusCounts: Record<PurchaseOrderStatus, number> = {} as Record<
          PurchaseOrderStatus,
          number
        >;
        const statusAmounts: Record<PurchaseOrderStatus, number> = {} as Record<
          PurchaseOrderStatus,
          number
        >;

        Object.values(PurchaseOrderStatus).forEach((status) => {
          statusCounts[status] = 0;
          statusAmounts[status] = 0;
        });

        completeHistory.push({
          date: currentDate.toJSDate(),
          ordersCount: 0,
          totalAmount: 0,
          statusCounts,
          statusAmounts,
        });
      }

      currentDate = currentDate.plus({ days: 1 });
    }

    return completeHistory;
  }

  /**
   * Builds the base filter for purchase order queries
   * @param companyId - The company ID
   * @param abacFilters - ABAC filters
   * @returns Base filter object
   */
  private buildBaseFilter(abacFilters: AbacFilter): Record<string, any> {
    return {
      deletedAt: null,
      ...abacFilters,
    };
  }

  /**
   * Builds the MongoDB aggregation pipeline for summary
   * @param baseFilter - Base filter to apply
   * @returns Aggregation pipeline
   */
  private buildSummaryPipeline(baseFilter: Record<string, any>) {
    return [
      { $match: baseFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 as const },
      },
    ];
  }

  /**
   * Processes aggregation results into a structured summary
   * @param results - Results from MongoDB aggregation
   * @returns Processed summary object
   */
  private processSummaryResults(results: StatusCount[]): PurchaseOrderSummary {
    const summary: PurchaseOrderSummary = {
      new: 0,
      delayed: 0,
      readyForApproval: 0,
      rejected: 0,
      total: 0,
    };

    // Procesar resultados usando el mapeo de estados
    results.forEach(({ _id: status, count }) => {
      const summaryKey = SUMMARY_STATUS_MAP[status];

      if (summaryKey) {
        summary[summaryKey] += count;
      }
      summary.total += count;
    });

    return summary;
  }

  /**
   * Finds a single purchase order by its ID with pagination for history and items
   * @param id - The ID of the purchase order to find
   * @param subPaginationDto - DTO containing pagination parameters for items and history
   * @returns Promise containing the found purchase order with paginated data
   * @throws NotFoundException if purchase order is not found
   * @throws HttpException if query fails
   */
  async findOne(
    id: string,
    subPaginationDto?: SubPaginationPurchaseOrderDto,
  ): Promise<PurchaseOrderByIdDto> {
    try {
      const {
        itemLimit = 10,
        itemSkip = 0,
        itemText = '',
        historyLimit = 10,
        historySkip = 0,
        historySearch = '',
        documentLimit = 10,
        documentSkip = 0,
        documentSearch = '',
        paymentEventsSearch = '',
      } = subPaginationDto || {};

      const paymentEventsLimit = Number(subPaginationDto?.paymentEventsLimit) || 10;
      const paymentEventsSkip = Number(subPaginationDto?.paymentEventsSkip) || 0;

      if (!Types.ObjectId.isValid(id)) {
        throw new HttpException('Invalid ID format', HttpStatus.BAD_REQUEST);
      }

      // Get total history count
      const totalFields = await this.purchaseOrderModel
        .findById(id)
        .select('companyId history documentUrls paymentSupportDocuments')
        .populate({
          path: 'history',
          model: PurchaseWorkflowHistory.name,
          match: {
            $or: [
              { event: { $regex: historySearch, $options: 'i' } },
              { 'userId.fullName': { $regex: historySearch, $options: 'i' } },
              { type: { $regex: historySearch, $options: 'i' } },
              { status: { $regex: historySearch, $options: 'i' } },
            ],
          },
          populate: {
            path: 'userId',
            model: User.name,
            select: 'fullName position',
          },
        })
        .lean();

      if (!totalFields) {
        throw new NotFoundException(`PURCHASE_ORDER_NOT_FOUND`);
      }

      const purchaseOrder = await this.purchaseOrderModel
        .findById(id)
        .populate(this.populatedPurchaseOrder)
        .populate({
          path: 'history',
          model: PurchaseWorkflowHistory.name,
          match: {
            $or: [
              { event: { $regex: historySearch, $options: 'i' } },
              { 'userId.fullName': { $regex: historySearch, $options: 'i' } },
              { type: { $regex: historySearch, $options: 'i' } },
              { status: { $regex: historySearch, $options: 'i' } },
            ],
          },
          options: {
            skip: historySkip,
            limit: historyLimit,
            sort: { timestamp: -1 },
          },
          populate: {
            path: 'userId',
            model: User.name,
            select: 'fullName position',
            populate: {
              path: 'position',
              model: Position.name,
              select: 'name',
              match: {
                companyId: totalFields.companyId,
              },
            },
          },
        })
        .populate({
          path: 'selectedSupplierId',
          model: Supplier.name,
          select:
            'name bankAccount bankNumber bankAccountType creditDays state images contactInformation',
        })
        .populate({
          path: 'documentUrls',
          model: Document.name,
          match: {
            $or: [
              { name: { $regex: documentSearch, $options: 'i' } },
              { 'userId.fullName': { $regex: documentSearch, $options: 'i' } },
              { description: { $regex: documentSearch, $options: 'i' } },
              { size: { $regex: documentSearch, $options: 'i' } },
              { link: { $regex: documentSearch, $options: 'i' } },
            ],
          },
          options: {
            skip: documentSkip,
            limit: documentLimit,
            sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
          },
          populate: [
            {
              path: 'userId',
              model: User.name,
              select: 'fullName position',
              populate: {
                path: 'position',
                model: Position.name,
                select: 'name',
                match: {
                  companyId: totalFields.companyId,
                },
              },
            },
            {
              path: 'documentIds',
              model: 'Document',
              options: {
                lean: true,
              },
            },
          ],
        })
        .populate({
          path: 'paymentSupportDocuments',
          model: 'Document',
        })
        .populate({
          path: 'approvedBy',
          model: User.name,
          select: 'fullName position',
          populate: {
            path: 'position',
            model: Position.name,
            select: 'name departmentId',
            match: {
              companyId: totalFields.companyId,
            },
            populate: {
              path: 'departmentId',
              model: Department.name,
              select: 'name',
              match: {
                companyId: totalFields.companyId,
              },
            },
          },
        })
        .populate({
          path: 'quotationId',
          model: Quotation.name,
          populate: {
            path: 'documentUrls',
            model: 'Document',
            options: {
              sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
            },
          },
        })
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${id} not found`);
      }

      // Aplicar filtro de texto si existe
      if (itemText && itemText.trim() !== '') {
        const searchRegex = new RegExp(itemText, 'i');

        purchaseOrder.items = purchaseOrder.items.filter(
          (item) =>
            searchRegex.test(item.name) || (item.description && searchRegex.test(item.description)),
        );
      }

      // Paginate items
      const itemsPaginated = paginateDataUtil(
        purchaseOrder.items,
        purchaseOrder.items.length,
        {
          limit: itemLimit,
          skip: itemSkip,
        },
        false,
      );

      // Paginate documentUrls
      const documentUrlsPaginated = paginateDataUtil(
        purchaseOrder.documentUrls,
        totalFields.documentUrls.length,
        {
          limit: documentLimit,
          skip: documentSkip,
        },
      );

      // Paginate history
      const historyPaginated = paginateDataUtil(purchaseOrder.history, totalFields.history.length, {
        limit: historyLimit,
        skip: historySkip,
      });

      // Pginacion de paymentEvents
      let filteredPaymentEvents = purchaseOrder.paymentEvents || [];

      if (paymentEventsSearch?.trim()) {
        const searchTerm = paymentEventsSearch.trim().toLowerCase();

        filteredPaymentEvents = filteredPaymentEvents.filter((event) => {
          if (event.eventNumber?.toLowerCase().includes(searchTerm)) return true;
          if (event.amount?.toString().includes(searchTerm)) return true;
          if (event.notes?.toLowerCase().includes(searchTerm)) return true;
          if ((event.createdBy as any)?.fullName?.toLowerCase()?.includes(searchTerm)) return true;
          if (event.status?.toLowerCase().includes(searchTerm)) return true;
          if (event.invoice?.invoiceNumber?.toLowerCase().includes(searchTerm)) return true;
          if (event.invoice?.documentName?.toLowerCase().includes(searchTerm)) return true;

          return false;
        });
      }

      const totalPaymentEvents = filteredPaymentEvents.length;
      const totalPaymentEventsPages = Math.ceil(totalPaymentEvents / paymentEventsLimit);

      purchaseOrder.paymentEvents = filteredPaymentEvents.slice(
        paymentEventsSkip,
        paymentEventsSkip + paymentEventsLimit,
      );

      return {
        ...purchaseOrder,
        items: itemsPaginated.items,
        totalItems: itemsPaginated.total,
        totalItemsPage: itemsPaginated.totalPages,
        totalHistory: historyPaginated.total,
        totalHistoryPage: historyPaginated.totalPages,
        totalDocumentUrls: documentUrlsPaginated.total,
        totalDocumentUrlsPage: documentUrlsPaginated.totalPages,
        totalPaymentEvents: totalPaymentEvents,
        totalPaymentEventsPage: totalPaymentEventsPages,
      };
    } catch (e) {
      if (e instanceof HttpException) {
        throw e;
      }
      console.log('e ->>>>', e);
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates an existing purchase order with support for complex operations
   * @param id - The ID of the purchase order to update
   * @param updatePurchaseOrderDto - The DTO containing updated purchase order data
   * @returns Promise containing the updated purchase order
   * @throws NotFoundException if purchase order is not found
   * @throws HttpException if update fails
   * @description Supports adding/removing notes, managing document URLs, and other complex update operations
   */
  async update(
    id: string,
    updatePurchaseOrderDto: UpdatePurchaseOrderDto,
    userId?: string,
  ) /* : Promise<PurchaseOrder> */ {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(id).lean();

      if (!purchaseOrder) {
        throw new HttpException('Purchase order not found', HttpStatus.NOT_FOUND);
      }

      const {
        businessAdvisor,
        notesToAdd,
        notesToRemove,
        addOrRemoveDocumentUrls,
        addOrRemovePaymentSupportDocuments,
        ...simpleFields
      } = updatePurchaseOrderDto;

      const updateQuery: UpdateQuery<PurchaseOrder> = { $set: simpleFields };

      const operationsMap = {
        notesToAdd: { $addToSet: { notes: { $each: notesToAdd } } },
        notesToRemove: { $pull: { notes: { $in: notesToRemove } } },
      };

      Object.entries(operationsMap).forEach(([key, operation]) => {
        if (updatePurchaseOrderDto?.[key]) {
          Object.assign(updateQuery, operation);
        }
      });

      if (addOrRemoveDocumentUrls) {
        const { action, documentUrl } = updatePurchaseOrderDto.addOrRemoveDocumentUrls;

        if (action === AddOrRemoveQuery.ADD) {
          if (!updateQuery.$addToSet) updateQuery.$addToSet = {};

          if (!updateQuery.$addToSet.documentUrls)
            updateQuery.$addToSet.documentUrls = { $each: [] };

          updateQuery.$addToSet.documentUrls.$each.push(documentUrl);
        }

        if (action === AddOrRemoveQuery.REMOVE) {
          const exists = purchaseOrder.documentUrls.some((url) => url.toString() === documentUrl);

          if (!exists) {
            throw new HttpException(
              `Document URL ${documentUrl} not found in pre-purchase order`,
              HttpStatus.BAD_REQUEST,
            );
          }

          if (!updateQuery.$pull) updateQuery.$pull = {};
          if (!updateQuery.$pull.documentUrls) updateQuery.$pull.documentUrls = { $in: [] };

          updateQuery.$pull.documentUrls.$in.push(documentUrl);
        }
      }

      if (addOrRemovePaymentSupportDocuments && addOrRemovePaymentSupportDocuments.length > 0) {
        const documents = updatePurchaseOrderDto.addOrRemovePaymentSupportDocuments;

        // Separar acciones ADD y REMOVE
        const documentsToAdd = documents.filter((doc) => doc.action === AddOrRemoveQuery.ADD);
        const documentsToRemove = documents.filter((doc) => doc.action === AddOrRemoveQuery.REMOVE);

        // Procesar documentos a agregar
        if (documentsToAdd.length > 0) {
          if (!updateQuery.$addToSet) updateQuery.$addToSet = {};

          const urlsToAdd = documentsToAdd.map((doc) => doc.documentUrl);

          updateQuery.$addToSet.paymentSupportDocuments = { $each: urlsToAdd };
        }

        // Procesar documentos a eliminar
        if (documentsToRemove.length > 0) {
          const urlsToRemove = documentsToRemove.map((doc) => doc.documentUrl);

          // Validar que todos los documentos a eliminar existan
          for (const documentUrl of urlsToRemove) {
            const exists = purchaseOrder.paymentSupportDocuments.some(
              (url) => url.toString() === documentUrl,
            );

            if (!exists) {
              throw new HttpException(
                `Document URL ${documentUrl} not found in pre-purchase order`,
                HttpStatus.BAD_REQUEST,
              );
            }
          }

          if (!updateQuery.$pull) updateQuery.$pull = {};
          updateQuery.$pull.paymentSupportDocuments = { $in: urlsToRemove };
        }
      }

      if (businessAdvisor) {
        console.log(
          'updatePurchaseOrderDto.businessAdvisor',
          updatePurchaseOrderDto.businessAdvisor,
        );
        await this.updateBusinessAdvisor(updateQuery, updatePurchaseOrderDto.businessAdvisor);
      }

      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(id, updateQuery, { new: true })
        .exec();

      if (!updatedPurchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${id} not found`);
      }

      // Emit event for purchase order update
      if (userId) {
        this.eventEmitter.emit('purchase-order-history', {
          entityId: updatedPurchaseOrder._id,
          entityType: HistoryEntityType.PURCHASE_ORDER,
          userId: new Types.ObjectId(userId),
          type: HistoryType.EDITION,
          status: HistoryStatus.SUCCESS,
          event: 'PURCHASE_ORDER_UPDATED',
        });
      }

      return updatedPurchaseOrder;
    } catch (e) {
      console.log('e', e);
      throw new HttpException(e, HttpStatus?.BAD_REQUEST);
    }
  }

  /**
   * Sends a supplier authorization request for a purchase order
   * @param purchaseOrderId - The ID of the purchase order to send the supplier authorization request for
   * @param supplierId - The ID of the supplier to send the supplier authorization request to
   * @param userId - The ID of the user sending the supplier authorization request
   * @returns Promise containing the updated purchase order and supplier
   */
  async supplierAuthorizationRequest(purchaseOrderId: string, supplierId: string, userId?: string) {
    try {
      const [purchaseOrderExists, supplierExists] = await Promise.all([
        await this.purchaseOrderModel.findById(purchaseOrderId).select('selectedSupplierId').lean(),
        await this.supplierModel.exists({ _id: supplierId }).lean(),
      ]);

      if (!purchaseOrderExists)
        throw new HttpException('Purchase order not found', HttpStatus.NOT_FOUND);

      if (!supplierExists) throw new HttpException('Supplier not found', HttpStatus.NOT_FOUND);

      if (purchaseOrderExists?.selectedSupplierId?.toString() !== supplierId)
        throw new HttpException('Supplier not belong to the purchase order', HttpStatus.FORBIDDEN);

      this.supplierModel.findByIdAndUpdate(supplierId, {
        $set: {
          status: SupplierStatus.IN_REVIEW,
        },
      });

      this.eventEmitter.emit('purchase-order-history', {
        entityId: purchaseOrderId,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'PURCHASE_ORDER_SUPPLIER_AUTHORIZATION_REQUEST',
      });

      this.eventEmitter.emit(
        'notification-supplier-authorization-request',
        purchaseOrderId,
        userId,
      );

      await this.purchaseOrderModel.findByIdAndUpdate(purchaseOrderId, {
        $set: {
          notificationsSupplierRequestSent: true,
        },
      });

      return { success: true, message: 'Supplier authorization request sent' };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Creates a reception record for a purchase order
   * @param purchaseOrderId - The ID of the purchase order to create reception for
   * @param createReceptionPurchaseOrder - The DTO containing reception data
   * @param requestUser - The authenticated user creating the reception
   * @returns Promise containing the updated purchase order with reception data
   * @throws HttpException if purchase order is not found or creation fails
   */
  async createReceptionPurchaseOrder(
    purchaseOrderId: string,
    createReceptionPurchaseOrder: CreateReceptionPurchaseOrderDto,
    requestUser: IUserDataJWT,
  ) {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new HttpException('PURCHASE ORDER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      // Validate that there are items if the reception is not rejected
      if (
        createReceptionPurchaseOrder.typeReception !== PurchaseOrderReceptionType.REJECTED &&
        (!createReceptionPurchaseOrder.items || createReceptionPurchaseOrder.items.length === 0)
      ) {
        throw new HttpException('ITEMS ARE REQUIRED FOR RECEPTION', HttpStatus.BAD_REQUEST);
      }

      const receptionPurchaseOrderEvent = {
        typeReception: createReceptionPurchaseOrder.typeReception,
        receptionDate: createReceptionPurchaseOrder.receptionDate,
        receptionBy: requestUser._id,
        receptionNotes: createReceptionPurchaseOrder.receptionNotes,
        items: [],
        evidenceDocumentsIds: createReceptionPurchaseOrder.evidenceDocumentsIds,
      };

      const itemsReceptionPurchaseOrder = [];
      const itemsPurchaseOrder = []; // Always initialize as an empty array

      if (createReceptionPurchaseOrder.items && createReceptionPurchaseOrder.items.length > 0) {
        purchaseOrder.items.forEach((item) => {
          const itemInReceptionPurchaseOrder = createReceptionPurchaseOrder.items.find(
            (itemReceptionPurchaseOrder) =>
              itemReceptionPurchaseOrder.itemId.toString() === item.itemId.toString(),
          );

          if (itemInReceptionPurchaseOrder) {
            // Validate quantity
            if (itemInReceptionPurchaseOrder.quantity > item.quantityPendingReceipt) {
              throw new HttpException(
                `Quantity for item ${item.itemId} exceeds pending receipt quantity`,
                HttpStatus.BAD_REQUEST,
              );
            }

            if (itemInReceptionPurchaseOrder.quantity < 0) {
              throw new HttpException(
                `Quantity for item ${item.itemId} cannot be negative`,
                HttpStatus.BAD_REQUEST,
              );
            }

            const newQuantityPendingReceipt =
              item.quantityPendingReceipt - itemInReceptionPurchaseOrder.quantity;
            const newQuantityReceived =
              item.quantityReceived + itemInReceptionPurchaseOrder.quantity;
            const newQuantityPendingDelivery =
              item.quantityPendingDelivery + itemInReceptionPurchaseOrder.quantity;

            let status = PurchaseOrderItemStatus.PENDING;

            if (newQuantityPendingReceipt === 0) {
              status = PurchaseOrderItemStatus.FULL_ACCEPTED;
            } else if (itemInReceptionPurchaseOrder.quantity > 0) {
              status = PurchaseOrderItemStatus.PARTIAL_ACCEPTED;
            }

            // Item for the reception event
            itemsReceptionPurchaseOrder.push({
              itemId: item.itemId,
              quantity: itemInReceptionPurchaseOrder.quantity,
              unitPrice: item.unitPrice,
              status: status,
            });

            // Item updated for the purchase order
            itemsPurchaseOrder.push({
              ...item,
              quantityPendingReceipt: newQuantityPendingReceipt,
              quantityReceived: newQuantityReceived,
              quantityPendingDelivery: newQuantityPendingDelivery,
              status: status,
            });
          } else {
            // Item not included in the reception - keep the same
            itemsPurchaseOrder.push(item);
          }
        });
      } else {
        // If there are no items, keep the original items
        itemsPurchaseOrder.push(...purchaseOrder.items);
      }

      receptionPurchaseOrderEvent.items = itemsReceptionPurchaseOrder;

      // Determine the overall status of the purchase order
      let overallStatus = purchaseOrder.status;
      let deliveredDate = undefined;
      let isDelivered = false;

      if (createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.COMPLETED) {
        overallStatus = PurchaseOrderStatus.received;
        deliveredDate = createReceptionPurchaseOrder.receptionDate;
        isDelivered = true;
      } else if (
        createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.REJECTED
      ) {
        overallStatus = PurchaseOrderStatus.rejected;
      } else if (
        createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.PARTIAL
      ) {
        overallStatus = PurchaseOrderStatus.partiallyReceived;
      }

      const purchaseOrderUpdated = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            $push: {
              receptionEvents: receptionPurchaseOrderEvent,
            },
            status: overallStatus,
            items: itemsPurchaseOrder,
            deliveredDate: deliveredDate,
            isDelivered: isDelivered,
          },
          {
            new: true,
          },
        )
        .populate('receptionEvents.evidenceDocumentsIds')
        .lean();

      if (createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.COMPLETED) {
        this.eventEmitter.emit('notification-reception-purchasing-assistant', {
          purchaseOrderId: purchaseOrderId,
          userId: requestUser._id,
          typeReception: PurchaseOrderReceptionType.COMPLETED,
        });
      }

      if (createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.PARTIAL) {
        this.eventEmitter.emit('notification-reception-purchasing-assistant', {
          purchaseOrderId: purchaseOrderId,
          userId: requestUser._id,
          typeReception: PurchaseOrderReceptionType.PARTIAL,
        });
      }

      if (createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.REJECTED) {
        this.eventEmitter.emit('notification-reception-purchasing-assistant', {
          purchaseOrderId: purchaseOrderId,
          userId: requestUser._id,
          typeReception: PurchaseOrderReceptionType.REJECTED,
        });
      }

      let historyType = '';

      switch (createReceptionPurchaseOrder.typeReception) {
        case PurchaseOrderReceptionType.COMPLETED:
          historyType = HistoryType.APPROVAL;
          break;
        case PurchaseOrderReceptionType.PARTIAL:
          historyType = HistoryType.EDITION;
          break;
        case PurchaseOrderReceptionType.REJECTED:
          historyType = HistoryType.REJECTION;
          break;
      }

      this.eventEmitter.emit('purchase-order-history', {
        entityId: purchaseOrderId,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(requestUser._id),
        type: historyType,
        status: HistoryStatus.SUCCESS,
        event: 'PURCHASE_ORDER_RECEPTION',
      });

      if (
        purchaseOrderUpdated.status &&
        createReceptionPurchaseOrder.typeReception === PurchaseOrderReceptionType.REJECTED
      ) {
        this.eventEmitter.emit('notification-purchase-order-reception-rejected', purchaseOrderId);
      }

      const eventReceptionCompleted = purchaseOrderUpdated.receptionEvents.find(
        (event) => event.typeReception === PurchaseOrderReceptionType.COMPLETED,
      );

      if (eventReceptionCompleted) {
        this.eventEmitter.emit('update-items-last-purchase-info', {
          items: purchaseOrderUpdated.items,
          purchaseDate: DateTime.now().toJSDate(),
        });
      }

      return purchaseOrderUpdated;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft deletes a purchase order by setting its deletedAt field
   * @param id - The ID of the purchase order to delete
   * @returns Promise containing the deleted purchase order
   * @throws NotFoundException if purchase order is not found
   * @throws HttpException if deletion fails
   */
  async remove(id: string, userId?: string): Promise<PurchaseOrder> {
    try {
      const deletedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(id, { deletedAt: new Date().toISOString() })
        .lean();

      if (!deletedPurchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${id} not found`);
      }

      // Emit event for purchase order deletion
      if (userId) {
        this.eventEmitter.emit('purchase-order-history', {
          entityId: deletedPurchaseOrder._id,
          entityType: HistoryEntityType.PURCHASE_ORDER,
          userId: new Types.ObjectId(userId),
          type: HistoryType.DELETION,
          status: HistoryStatus.SUCCESS,
          event: 'PURCHASE_ORDER_DELETED',
        });
      }

      return deletedPurchaseOrder;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates the business advisor for a purchase order
   * @param updateQuery - The query to update the purchase order
   * @param businessAdvisor - The business advisor to update
   */
  private async updateBusinessAdvisor(
    updateQuery: UpdateQuery<PurchaseOrder>,
    businessAdvisor: BussinessAdvisor,
  ) {
    if (!businessAdvisor) return;

    const { name, position, email, phone } = businessAdvisor;

    // Verificar si hay datos para actualizar
    const hasData = [name, position, email, phone].some(
      (field) => typeof field === 'string' && field.trim() !== '',
    );

    if (!hasData) return;

    if (!updateQuery.$set) updateQuery.$set = {};

    // Actualizar solo los campos individuales
    if (name !== undefined) updateQuery.$set['businessAdvisor.name'] = name;
    if (position !== undefined) updateQuery.$set['businessAdvisor.position'] = position;
    if (email !== undefined) updateQuery.$set['businessAdvisor.email'] = email;
    if (phone !== undefined) updateQuery.$set['businessAdvisor.phone'] = phone;
  }

  // ==========================================
  // DELAYED ORDERS MANAGEMENT METHODS
  // ==========================================

  /**
   * Checks and updates the status of delayed purchase orders based on estimated delivery date
   * @param companyId - Company ID (optional, if not provided checks all companies)
   * @returns Promise with the verification result
   * @throws HttpException if verification fails
   */
  async checkAndUpdateDelayedOrders(companyId?: string): Promise<{
    totalChecked: number;
    updatedToDelayed: number;
    alreadyDelayed: number;
    onTime: number;
    details: Array<{
      orderId: string;
      serial: string;
      status: string;
      estimatedDelivery: Date;
      daysOverdue: number;
    }>;
  }> {
    try {
      const now = new Date();
      const filter: Record<string, any> = {
        deletedAt: null,
        status: {
          $in: [
            // Estados que pueden estar retrasadas (aún no recibidas/entregadas completamente)
            PurchaseOrderStatus.new,
            PurchaseOrderStatus.onReview,
            PurchaseOrderStatus.delayed,
            PurchaseOrderStatus.partiallyReceived,
            PurchaseOrderStatus.readyForApproval,
            PurchaseOrderStatus.approved,
            PurchaseOrderStatus.gestioned,
          ],
        },
        estimatedDelivery: { $exists: true, $ne: null },
        isDelivered: { $ne: true },
      };

      if (companyId) {
        filter.companyId = new Types.ObjectId(companyId);
      }

      // Find orders that might be delayed
      const ordersToCheck = await this.purchaseOrderModel
        .find(filter)
        .select('_id serial status estimatedDelivery orderDate items')
        .lean();

      let totalChecked = 0;
      let updatedToDelayed = 0;
      let alreadyDelayed = 0;
      let onTime = 0;
      const details: Array<{
        orderId: string;
        serial: string;
        status: string;
        estimatedDelivery: Date;
        daysOverdue: number;
      }> = [];

      for (const order of ordersToCheck) {
        totalChecked++;

        if (!order.estimatedDelivery) {
          continue;
        }

        const estimatedDeliveryDate = new Date(order.estimatedDelivery);

        const daysOverdue = Math.floor(
          (now.getTime() - estimatedDeliveryDate.getTime()) / (1000 * 60 * 60 * 24),
        );

        const orderDetail = {
          orderId: order._id.toString(),
          serial: order.serial || order._id.toString(),
          status: order.status,
          estimatedDelivery: estimatedDeliveryDate,
          daysOverdue: daysOverdue > 0 ? daysOverdue : 0,
        };

        // Verificar si la orden tiene items pendientes
        const hasPendingItems = order.items.some((item) => item.quantityPendingReceipt > 0);

        // Solo marcar como retrasada si tiene items pendientes Y la fecha ya pasó
        const isDelayed = hasPendingItems && now > estimatedDeliveryDate;

        if (isDelayed) {
          const orderItemsUpdated = [];

          for (const item of order.items) {
            // Marcar como DELAYED solo los items que están pendientes
            if (item.quantityPendingReceipt > 0) {
              item.status = PurchaseOrderItemStatus.DELAYED;
            }
            orderItemsUpdated.push(item);
          }

          if (order.status !== PurchaseOrderStatus.delayed) {
            // Emit status change event
            this.eventEmitter.emit('purchase-order-history', {
              entityId: order._id,
              entityType: HistoryEntityType.PURCHASE_ORDER,
              userId: null, // Automatic system
              type: HistoryType.EDITION,
              status: HistoryStatus.SUCCESS,
              event: 'PURCHASE_ORDER_MARKED_DELAYED',
              metadata: {
                previousStatus: order.status,
                newStatus: PurchaseOrderStatus.delayed,
                daysOverdue,
                estimatedDelivery: estimatedDeliveryDate,
              },
            });

            updatedToDelayed++;
            orderDetail.status = PurchaseOrderStatus.delayed;

            // Actualizar la orden a delayed
            await this.purchaseOrderModel.findByIdAndUpdate(order._id, {
              status: PurchaseOrderStatus.delayed,
              items: orderItemsUpdated,
            });
          } else {
            alreadyDelayed++;
            // Actualizar solo los items para órdenes ya retrasadas
            await this.purchaseOrderModel.findByIdAndUpdate(order._id, {
              items: orderItemsUpdated,
            });
          }
        } else {
          onTime++;
          // No actualizar órdenes que están a tiempo
        }

        details.push(orderDetail);
      }

      this.logger.log(
        `Delayed orders check completed: ${totalChecked} checked, ${updatedToDelayed} updated to delayed, ${alreadyDelayed} already delayed, ${onTime} on time`,
      );

      return {
        totalChecked,
        updatedToDelayed,
        alreadyDelayed,
        onTime,
        details,
      };
    } catch (e) {
      this.logger.error('Error checking delayed orders:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets delayed orders statistics for a specific company
   * @param companyId - Company ID
   * @returns Promise with delayed orders statistics
   * @throws HttpException if query fails
   */
  async getDelayedOrdersStats(companyId: string): Promise<{
    totalDelayed: number;
    averageDelayDays: number;
    mostDelayedOrder: {
      orderId: string;
      serial: string;
      daysOverdue: number;
      estimatedDelivery: Date;
    } | null;
    delayedByDays: Array<{
      daysRange: string;
      count: number;
    }>;
  }> {
    try {
      const now = new Date();
      const filter = {
        deletedAt: null,
        companyId: new Types.ObjectId(companyId),
        status: PurchaseOrderStatus.delayed,
        estimatedDelivery: { $exists: true, $ne: null },
      };

      const delayedOrders = await this.purchaseOrderModel
        .find(filter)
        .select('_id serial estimatedDelivery')
        .lean();

      const totalDelayed = delayedOrders.length;
      let totalDelayDays = 0;
      let mostDelayedOrder = null;
      let maxDelayDays = 0;

      const delayedByDays = [
        { daysRange: '1-3 days', count: 0 },
        { daysRange: '4-7 days', count: 0 },
        { daysRange: '8-15 days', count: 0 },
        { daysRange: '16-30 days', count: 0 },
        { daysRange: 'More than 30 days', count: 0 },
      ];

      for (const order of delayedOrders) {
        const estimatedDeliveryDate = new Date(order.estimatedDelivery);
        const daysOverdue = Math.floor(
          (now.getTime() - estimatedDeliveryDate.getTime()) / (1000 * 60 * 60 * 24),
        );

        totalDelayDays += daysOverdue;

        if (daysOverdue > maxDelayDays) {
          maxDelayDays = daysOverdue;
          mostDelayedOrder = {
            orderId: order._id.toString(),
            serial: order.serial || order._id.toString(),
            daysOverdue,
            estimatedDelivery: estimatedDeliveryDate,
          };
        }

        // Categorize by day range
        if (daysOverdue >= 1 && daysOverdue <= 3) {
          delayedByDays[0].count++;
        } else if (daysOverdue >= 4 && daysOverdue <= 7) {
          delayedByDays[1].count++;
        } else if (daysOverdue >= 8 && daysOverdue <= 15) {
          delayedByDays[2].count++;
        } else if (daysOverdue >= 16 && daysOverdue <= 30) {
          delayedByDays[3].count++;
        } else if (daysOverdue > 30) {
          delayedByDays[4].count++;
        }
      }

      const averageDelayDays = totalDelayed > 0 ? Math.round(totalDelayDays / totalDelayed) : 0;

      return {
        totalDelayed,
        averageDelayDays,
        mostDelayedOrder,
        delayedByDays,
      };
    } catch (e) {
      this.logger.error('Error getting delayed orders stats:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  // ==========================================
  // DELAY COMMUNICATION MANAGEMENT METHODS
  // ==========================================

  /**
   * Adds a delay communication record to a purchase order
   * @param purchaseOrderId - Purchase order ID
   * @param addDelayCommunicationDto - Communication data
   * @param userId - User ID who is adding the communication
   * @returns Promise with the updated purchase order
   * @throws HttpException if purchase order is not found or operation fails
   */
  async addDelayCommunication(
    purchaseOrderId: string,
    addDelayCommunicationDto: AddDelayCommunicationDto,
    userId: string,
  ): Promise<PurchaseOrder> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId);

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      const communicationRecord = {
        ...addDelayCommunicationDto,
        recordedBy: new Types.ObjectId(userId),
        createdAt: new Date(),
      };

      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            $push: {
              delayCommunications: communicationRecord,
            },
          },
          { new: true },
        )
        .populate('delayCommunications.recordedBy', 'fullName')
        .lean();

      // Emit event for delay communication addition
      this.eventEmitter.emit('purchase-order-history', {
        entityId: updatedPurchaseOrder._id,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DELAY_COMMUNICATION_ADDED',
        metadata: {
          communicationMedium: addDelayCommunicationDto.communicationMedium,
          contactName: addDelayCommunicationDto.contactName,
        },
      });

      this.logger.log(
        `Delay communication added to purchase order ${purchaseOrderId} by user ${userId}`,
      );

      return updatedPurchaseOrder;
    } catch (e) {
      this.logger.error('Error adding delay communication:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets delay communications for a specific purchase order
   * @param purchaseOrderId - Purchase order ID
   * @returns Promise with delay communications
   * @throws HttpException if purchase order is not found
   */
  async getDelayCommunications(purchaseOrderId: string): Promise<DelayCommunicationResponseDto[]> {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('delayCommunications.recordedBy', 'fullName')
        .select('delayCommunications')
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      return (
        purchaseOrder.delayCommunications?.map((comm) => ({
          id: comm._id?.toString() || '',
          contactName: comm.contactName,
          contactPosition: comm.contactPosition,
          contactPhone: comm.contactPhone,
          contactEmail: comm.contactEmail,
          communicationDate: comm.communicationDate,
          communicationMedium: comm.communicationMedium,
          notes: comm.notes,
          evidenceDocuments: comm.evidenceDocuments,
          recordedBy: comm.recordedBy?.toString(),
          recordedByName: (comm.recordedBy as any)?.fullName,
          createdAt: comm.createdAt || new Date(),
        })) || []
      );
    } catch (e) {
      this.logger.error('Error getting delay communications:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates a specific delay communication record
   * @param purchaseOrderId - Purchase order ID
   * @param communicationId - Communication record ID
   * @param updateData - Updated communication data
   * @param userId - User ID who is updating the communication
   * @returns Promise with the updated purchase order
   * @throws HttpException if purchase order or communication is not found
   */
  async updateDelayCommunication(
    purchaseOrderId: string,
    communicationId: string,
    updateData: Partial<AddDelayCommunicationDto>,
    userId: string,
  ): Promise<PurchaseOrder> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId);

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      const communicationIndex = purchaseOrder.delayCommunications?.findIndex(
        (comm) => comm._id?.toString() === communicationId,
      );

      if (communicationIndex === -1 || communicationIndex === undefined) {
        throw new NotFoundException(`Communication record with ID ${communicationId} not found`);
      }

      // Update the specific communication record
      const updateQuery = {};

      Object.keys(updateData).forEach((key) => {
        updateQuery[`delayCommunications.${communicationIndex}.${key}`] = updateData[key];
      });

      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(purchaseOrderId, updateQuery, { new: true })
        .populate('delayCommunications.recordedBy', 'fullName')
        .lean();

      // Emit event for delay communication update
      this.eventEmitter.emit('purchase-order-history', {
        entityId: updatedPurchaseOrder._id,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DELAY_COMMUNICATION_UPDATED',
        metadata: {
          communicationId,
          updatedFields: Object.keys(updateData),
        },
      });

      this.logger.log(
        `Delay communication ${communicationId} updated in purchase order ${purchaseOrderId} by user ${userId}`,
      );

      return updatedPurchaseOrder;
    } catch (e) {
      this.logger.error('Error updating delay communication:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Removes a specific delay communication record
   * @param purchaseOrderId - Purchase order ID
   * @param communicationId - Communication record ID
   * @param userId - User ID who is removing the communication
   * @returns Promise with the updated purchase order
   * @throws HttpException if purchase order or communication is not found
   */
  async removeDelayCommunication(
    purchaseOrderId: string,
    communicationId: string,
    userId: string,
  ): Promise<PurchaseOrder> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId);

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      const communicationExists = purchaseOrder.delayCommunications?.some(
        (comm) => comm._id?.toString() === communicationId,
      );

      if (!communicationExists) {
        throw new NotFoundException(`Communication record with ID ${communicationId} not found`);
      }

      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            $pull: {
              delayCommunications: { _id: new Types.ObjectId(communicationId) },
            },
          },
          { new: true },
        )
        .populate('delayCommunications.recordedBy', 'fullName')
        .lean();

      // Emit event for delay communication removal
      this.eventEmitter.emit('purchase-order-history', {
        entityId: updatedPurchaseOrder._id,
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.DELETION,
        status: HistoryStatus.SUCCESS,
        event: 'DELAY_COMMUNICATION_REMOVED',
        metadata: {
          communicationId,
        },
      });

      this.logger.log(
        `Delay communication ${communicationId} removed from purchase order ${purchaseOrderId} by user ${userId}`,
      );

      return updatedPurchaseOrder;
    } catch (e) {
      this.logger.error('Error removing delay communication:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets statistics about delay communications for a specific company
   * @param companyId - Company ID
   * @returns Promise with delay communication statistics
   * @throws HttpException if query fails
   */
  async getDelayCommunicationStats(companyId: string): Promise<{
    totalCommunications: number;
    communicationsByMedium: Array<{
      medium: CommunicationMedium;
      count: number;
    }>;
    recentCommunications: Array<{
      purchaseOrderId: string;
      serial: string;
      contactName: string;
      communicationDate: Date;
      medium: CommunicationMedium;
    }>;
  }> {
    try {
      const pipeline: any[] = [
        {
          $match: {
            companyId: new Types.ObjectId(companyId),
            delayCommunications: { $exists: true, $ne: [] },
          },
        },
        {
          $unwind: '$delayCommunications',
        },
        {
          $group: {
            _id: '$delayCommunications.communicationMedium',
            count: { $sum: 1 },
            communications: {
              $push: {
                purchaseOrderId: '$_id',
                serial: '$serial',
                contactName: '$delayCommunications.contactName',
                communicationDate: '$delayCommunications.communicationDate',
                medium: '$delayCommunications.communicationMedium',
              },
            },
          },
        },
        {
          $sort: { count: -1 },
        },
      ];

      const results = await this.purchaseOrderModel.aggregate(pipeline);

      const communicationsByMedium = results.map((result) => ({
        medium: result._id,
        count: result.count,
      }));

      const totalCommunications = results.reduce((sum, result) => sum + result.count, 0);

      const recentCommunications = results
        .flatMap((result) => result.communications)
        .sort(
          (a, b) =>
            new Date(b.communicationDate).getTime() - new Date(a.communicationDate).getTime(),
        )
        .slice(0, 10);

      return {
        totalCommunications,
        communicationsByMedium,
        recentCommunications,
      };
    } catch (e) {
      this.logger.error('Error getting delay communication stats:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets orders that can be cancelled or rescheduled
   * @param companyId - Company ID
   * @returns Promise with orders that can be modified
   * @throws HttpException if query fails
   */
  async getModifiableOrders(companyId: string): Promise<{
    cancellableOrders: Array<{
      _id: string;
      serial: string;
      status: string;
      estimatedDelivery: Date;
      totalAmount: number;
      selectedSupplierId: string;
    }>;
    reschedulableOrders: Array<{
      _id: string;
      serial: string;
      status: string;
      estimatedDelivery: Date;
      totalAmount: number;
      selectedSupplierId: string;
    }>;
  }> {
    try {
      const cancellableStatuses = [
        PurchaseOrderStatus.new,
        PurchaseOrderStatus.delayed,
        PurchaseOrderStatus.readyForApproval,
        PurchaseOrderStatus.onReview,
        PurchaseOrderStatus.approved,
      ];

      const reschedulableStatuses = [
        PurchaseOrderStatus.new,
        PurchaseOrderStatus.delayed,
        PurchaseOrderStatus.readyForApproval,
        PurchaseOrderStatus.onReview,
        PurchaseOrderStatus.approved,
      ];

      const [cancellableOrders, reschedulableOrders] = await Promise.all([
        this.purchaseOrderModel
          .find({
            companyId: new Types.ObjectId(companyId),
            status: { $in: cancellableStatuses },
          })
          .select('_id serial status estimatedDelivery totalAmount selectedSupplierId')
          .lean(),
        this.purchaseOrderModel
          .find({
            companyId: new Types.ObjectId(companyId),
            status: { $in: reschedulableStatuses },
          })
          .select('_id serial status estimatedDelivery totalAmount selectedSupplierId')
          .lean(),
      ]);

      return {
        cancellableOrders: cancellableOrders.map((order) => ({
          _id: order._id.toString(),
          serial: order.serial,
          status: order.status,
          estimatedDelivery: order.estimatedDelivery,
          totalAmount: order.totalAmount,
          selectedSupplierId: order.selectedSupplierId?.toString(),
        })),
        reschedulableOrders: reschedulableOrders.map((order) => ({
          _id: order._id.toString(),
          serial: order.serial,
          status: order.status,
          estimatedDelivery: order.estimatedDelivery,
          totalAmount: order.totalAmount,
          selectedSupplierId: order.selectedSupplierId?.toString(),
        })),
      };
    } catch (e) {
      this.logger.error('Error getting modifiable orders:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets statistics about cancelled and rescheduled orders
   * @param companyId - Company ID
   * @returns Promise with cancellation and rescheduling statistics
   * @throws HttpException if query fails
   */
  async getOrderModificationStats(companyId: string): Promise<{
    totalCancelled: number;
    totalRescheduled: number;
    cancellationReasons: Array<{
      reason: string;
      count: number;
    }>;
    reschedulingTrends: Array<{
      month: string;
      rescheduled: number;
      cancelled: number;
    }>;
  }> {
    try {
      const pipeline: any[] = [
        {
          $match: {
            companyId: new Types.ObjectId(companyId),
            $or: [
              { status: PurchaseOrderStatus.cancelled },
              { rescheduledDate: { $exists: true } },
            ],
          },
        },
        {
          $group: {
            _id: null,
            totalCancelled: {
              $sum: {
                $cond: [{ $eq: ['$status', PurchaseOrderStatus.cancelled] }, 1, 0],
              },
            },
            totalRescheduled: {
              $sum: {
                $cond: [{ $ne: ['$rescheduledDate', null] }, 1, 0],
              },
            },
            cancellationReasons: {
              $push: {
                $cond: [
                  { $eq: ['$status', PurchaseOrderStatus.cancelled] },
                  '$cancellationReason',
                  null,
                ],
              },
            },
            rescheduledOrders: {
              $push: {
                $cond: [{ $ne: ['$rescheduledDate', null] }, '$$ROOT', null],
              },
            },
          },
        },
        {
          $project: {
            totalCancelled: 1,
            totalRescheduled: 1,
            cancellationReasons: {
              $filter: {
                input: '$cancellationReasons',
                cond: { $ne: ['$$this', null] },
              },
            },
            rescheduledOrders: {
              $filter: {
                input: '$rescheduledOrders',
                cond: { $ne: ['$$this', null] },
              },
            },
          },
        },
      ];

      const results = await this.purchaseOrderModel.aggregate(pipeline);
      const result = results[0] || {
        totalCancelled: 0,
        totalRescheduled: 0,
        cancellationReasons: [],
        rescheduledOrders: [],
      };

      // Group cancellation reasons
      const reasonCounts = result.cancellationReasons.reduce((acc, reason) => {
        acc[reason] = (acc[reason] || 0) + 1;

        return acc;
      }, {});

      const cancellationReasons = Object.entries(reasonCounts).map(([reason, count]) => ({
        reason,
        count: count as number,
      }));

      // Group by month for trends
      const monthlyData = result.rescheduledOrders.reduce((acc, order) => {
        const month = new Date(order.rescheduledDate).toISOString().substring(0, 7);

        if (!acc[month]) {
          acc[month] = { rescheduled: 0, cancelled: 0 };
        }
        acc[month].rescheduled++;

        return acc;
      }, {});

      const reschedulingTrends = Object.entries(monthlyData).map(([month, data]) => ({
        month,
        rescheduled: (data as any).rescheduled,
        cancelled: (data as any).cancelled,
      }));

      return {
        totalCancelled: result.totalCancelled,
        totalRescheduled: result.totalRescheduled,
        cancellationReasons,
        reschedulingTrends,
      };
    } catch (e) {
      this.logger.error('Error getting order modification stats:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  // ==========================================
  // SUPPLIER REVIEW REQUEST METHODS
  // ==========================================

  /**
   * Requests supplier review and notifies authorizers
   * @param supplierReviewRequestDto - Supplier review request data
   * @param userId - User ID who is requesting the review
   * @returns Promise with success response
   * @throws HttpException if purchase order or supplier is not found
   */
  async requestSupplierReview(
    supplierReviewRequestDto: SupplierReviewRequestDto,
    userId: string,
  ): Promise<{
    success: boolean;
    message: string;
    purchaseOrderId: string;
    supplierId: string;
  }> {
    try {
      const { purchaseOrderId, supplierId, comment } = supplierReviewRequestDto;

      // Verify purchase order exists
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Verify supplier exists
      const supplier = await this.supplierModel.findById(supplierId).lean();

      if (!supplier) {
        throw new NotFoundException(`Supplier with ID ${supplierId} not found`);
      }

      // Check if supplier is already approved
      if (supplier.state === SupplierStatus.ACTIVE) {
        throw new HttpException(
          'Supplier is already approved and does not require review',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Emit event for supplier review request
      this.eventEmitter.emit('supplier-review-requested', {
        purchaseOrderId,
        supplierId,
        requestedBy: userId,
        comment,
      });

      // Emit event for purchase order history
      this.eventEmitter.emit('purchase-order-history', {
        entityId: new Types.ObjectId(purchaseOrderId),
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'SUPPLIER_REVIEW_REQUESTED',
        metadata: {
          supplierId,
          supplierName: supplier.name,
          comment,
        },
      });

      this.logger.log(
        `Supplier review requested for order ${purchaseOrderId} and supplier ${supplierId} by user ${userId}`,
      );

      return {
        success: true,
        message: 'Supplier review request sent successfully to authorizers',
        purchaseOrderId: purchaseOrderId.toString(),
        supplierId: supplierId.toString(),
      };
    } catch (e) {
      this.logger.error('Error requesting supplier review:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Validates if a supplier is authorized for a purchase order
   * @param purchaseOrderId - Purchase order ID
   * @param supplierId - Supplier ID
   * @returns Promise with validation result
   * @throws HttpException if purchase order or supplier is not found
   */
  async validateSupplierForPurchaseOrder(
    purchaseOrderId: string,
    supplierId: string,
  ): Promise<{
    isValid: boolean;
    supplierStatus: string;
    requiresReview: boolean;
    message: string;
  }> {
    try {
      // Verify purchase order exists
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Verify supplier exists
      const supplier = await this.supplierModel.findById(supplierId).lean();

      if (!supplier) {
        throw new NotFoundException(`Supplier with ID ${supplierId} not found`);
      }

      const isActive = supplier.state === SupplierStatus.ACTIVE;
      const requiresReview = !isActive;

      let message = '';

      if (isActive) {
        message = 'Supplier is approved and ready for use';
      } else if (supplier.state === SupplierStatus.IN_REVIEW) {
        message = 'Supplier is currently under review';
      } else if (supplier.state === SupplierStatus.SUSPENDED) {
        message = 'Supplier is suspended and requires review';
      } else if (supplier.state === SupplierStatus.ELIMINATED) {
        message = 'Supplier has been eliminated and cannot be used';
      } else {
        message = 'Supplier status is unknown and requires review';
      }

      return {
        isValid: isActive,
        supplierStatus: supplier.state,
        requiresReview,
        message,
      };
    } catch (e) {
      this.logger.error('Error validating supplier for purchase order:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  // ==========================================
  // ORDER DELIVERY METHODS
  // ==========================================

  /**
   * Resends OTP code for delivery
   * @param purchaseOrderId - Purchase order ID
   * @param userId - User ID requesting OTP resend
   * @returns Promise with new OTP generation result
   * @throws HttpException if delivery was not initiated or operation fails
   */
  async resendDeliveryOtp(
    purchaseOrderId: string,
    userId: string,
  ): Promise<{
    success: boolean;
    message: string;
    otpCode: string;
    expiresAt: Date;
  }> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Check if delivery was initiated
      if (!purchaseOrder.deliveryOtpCode) {
        throw new HttpException(
          'Delivery has not been initiated. Please initiate delivery first.',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Generate new 6-digit OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

      // Update purchase order with new OTP
      await this.purchaseOrderModel.findByIdAndUpdate(purchaseOrderId, {
        deliveryOtpCode: otpCode,
        deliveryOtpGeneratedAt: new Date(),
        deliveryOtpExpiresAt: expiresAt,
      });

      this.notificationsService.emitOtpForOrder(purchaseOrderId, otpCode, 60);

      // Emit event for OTP resend
      this.eventEmitter.emit('purchase-order-history', {
        entityId: new Types.ObjectId(purchaseOrderId),
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DELIVERY_OTP_RESENT',
        metadata: {
          newOtpCode: otpCode,
        },
      });

      this.logger.log(
        `Delivery OTP resent for order ${purchaseOrderId} by user ${userId}. New OTP: ${otpCode}`,
      );

      return {
        success: true,
        message: 'OTP code resent successfully',
        otpCode,
        expiresAt,
      };
    } catch (e) {
      this.logger.error('Error resending delivery OTP:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets delivery status and information for a purchase order
   * @param purchaseOrderId - Purchase order ID
   * @returns Promise with delivery status information
   * @throws HttpException if purchase order is not found
   */
  async getDeliveryStatus(purchaseOrderId: string): Promise<{
    canDeliver: boolean;
    isDeliveryInitiated: boolean;
    otpExpiresAt?: Date;
    deliveredDate?: Date;
    deliveredBy?: string;
    deliveryNotes?: string;
    status: string;
    message: string;
  }> {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('deliveredBy', 'fullName')
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      const canDeliver = purchaseOrder.status === PurchaseOrderStatus.received;
      const isDeliveryInitiated = !!purchaseOrder.deliveryOtpCode;
      const isDelivered = purchaseOrder.status === PurchaseOrderStatus.delivered;

      let message = '';

      if (isDelivered) {
        message = 'Order has been delivered';
      } else if (isDeliveryInitiated) {
        const isOtpExpired =
          purchaseOrder.deliveryOtpExpiresAt && new Date() > purchaseOrder.deliveryOtpExpiresAt;

        message = isOtpExpired
          ? 'OTP has expired. Please resend OTP.'
          : 'Delivery initiated. Please enter OTP code.';
      } else if (canDeliver) {
        message = 'Order is ready for delivery';
      } else {
        message = 'Order is not ready for delivery';
      }

      return {
        canDeliver,
        isDeliveryInitiated,
        otpExpiresAt: purchaseOrder.deliveryOtpExpiresAt,
        deliveredDate: purchaseOrder.deliveredDate,
        deliveredBy: (purchaseOrder.deliveredBy as any)?.fullName,
        deliveryNotes: purchaseOrder.deliveryNotes,
        status: purchaseOrder.status,
        message,
      };
    } catch (e) {
      this.logger.error('Error getting delivery status:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets available items for delivery from a purchase order
   * @param purchaseOrderId - Purchase order ID
   * @returns Promise with available items for delivery
   * @throws HttpException if purchase order is not found
   */
  async getAvailableItemsForDelivery(purchaseOrderId: string): Promise<{
    items: Array<{
      itemId: string;
      itemName: string;
      description?: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }>;
    totalItems: number;
    totalValue: number;
  }> {
    try {
      const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId).lean();

      if (!purchaseOrder) {
        throw new NotFoundException(`Purchase Order with ID ${purchaseOrderId} not found`);
      }

      // Check if order can be delivered
      if (
        purchaseOrder.status !== PurchaseOrderStatus.received &&
        purchaseOrder.status !== PurchaseOrderStatus.partiallyReceived
      ) {
        throw new HttpException(
          'Order must be in received or partiallyReceived status to initiate delivery',
          HttpStatus.BAD_REQUEST,
        );
      }

      const items = purchaseOrder.items
        .filter((item) => item.quantityPendingDelivery > 0)
        .map((item) => {
          return {
            itemId: item.itemId.toString(),
            itemName: item.name,
            description: item.description,
            quantity: item.quantityPendingDelivery,
            pendingQuantity: item.quantityPendingDelivery,
            deliveredQuantity: item.quantityDelivered,
            unitPrice: item.unitPrice,
            totalPrice: item.quantityPendingDelivery * item.unitPrice,
          };
        });

      const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
      const totalValue = items.reduce((sum, item) => sum + item.totalPrice, 0);

      return {
        items,
        totalItems,
        totalValue,
      };
    } catch (e) {
      this.logger.error('Error getting available items for delivery:', e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async selectDeliveryItems(
    purchaseOrderId: string,
    selectedItems: Array<{
      itemId: string;
      quantity: number;
    }>,
  ) {
    const purchaseOrder = await this.purchaseOrderModel.findById(purchaseOrderId);

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found');
    }

    // validar estado
    if (
      purchaseOrder.status !== PurchaseOrderStatus.received &&
      purchaseOrder.status !== PurchaseOrderStatus.partiallyReceived
    ) {
      throw new HttpException(
        'Order must be in received or partiallyReceived status to select delivery items',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Construir la lista de ítems seleccionados a partir de los disponibles
    const selectedDeliveryItems = selectedItems.map((selected) => {
      const originalItem = purchaseOrder.items.find(
        (i) => i.itemId.toString() === selected.itemId.toString(),
      );

      if (!originalItem) {
        throw new BadRequestException(`Item ${selected.itemId} not found in order`);
      }

      if (selected.quantity > originalItem.quantity) {
        throw new BadRequestException(
          `Quantity for item ${originalItem.name} exceeds available amount`,
        );
      }

      return {
        itemId: originalItem.itemId,
        itemName: originalItem.name,
        type: originalItem.type,
        description: originalItem.description,
        quantity: selected.quantity,
        unitPrice: originalItem.unitPrice,
        totalPrice: selected.quantity * originalItem.unitPrice,
      };
    });

    // Guardar en la orden
    purchaseOrder.selectedDeliveryItems = selectedDeliveryItems;
    purchaseOrder.deliveryInitiatedAt = new Date();

    await purchaseOrder.save();

    return {
      purchaseOrderId: purchaseOrder._id.toString(),
      selectedDeliveryItems,
    };
  }

  /**
   * Gets the selected delivery items for a purchase order
   * IMPORTANT: This returns ONLY the items and quantities selected by the requester for delivery,
   * NOT the total quantities from the original purchase order.
   * @param purchaseOrderId - The purchase order ID
   * @returns Promise with selected delivery items information (only selected quantities)
   */
  async getSelectedDeliveryItems(
    purchaseOrderId: string,
    page: number = 1,
    limit: number = 10,
    search?: string,
  ) {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('deliveryInitiatedBy', 'fullName email')
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException('Purchase order not found');
      }

      if (
        !purchaseOrder.selectedDeliveryItems ||
        purchaseOrder.selectedDeliveryItems.length === 0
      ) {
        throw new BadRequestException('Delivery has not been initiated for this order');
      }

      if (
        purchaseOrder.lastDeliveryOfItemsCompleted === undefined ||
        purchaseOrder.lastDeliveryOfItemsCompleted === true
      ) {
        throw new BadRequestException('Delivery has not been initiated for this order');
      }

      // 🔎 Búsqueda en nombre, tipo o descripción
      let filteredItems = purchaseOrder.selectedDeliveryItems;

      if (search) {
        const searchLower = search.toLowerCase();

        filteredItems = filteredItems.filter(
          (item) =>
            item.itemName?.toLowerCase().includes(searchLower) ||
            item.type?.toLowerCase().includes(searchLower) ||
            item.description?.toLowerCase().includes(searchLower),
        );
      }

      // 📄 Paginación
      const startIndex = (page - 1) * limit;
      const paginatedItems = filteredItems.slice(startIndex, startIndex + limit);

      const totalItems = filteredItems.length;
      const totalValue = filteredItems.reduce((sum, item) => sum + item.totalPrice, 0);

      return {
        purchaseOrderId: purchaseOrder._id.toString(),
        deliveryInitiatedAt: purchaseOrder.deliveryInitiatedAt,
        deliveryInitiatedBy: purchaseOrder.deliveryInitiatedBy,
        selectedItems: paginatedItems.map((item) => ({
          itemId: item.itemId,
          name: item.itemName,
          type: item.type || 'N/A',
          description: item.description || 'N/A',
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })),
        totalItems,
        totalValue,
        pagination: {
          currentPage: page,
          limit,
          totalPages: Math.ceil(totalItems / limit),
        },
      };
    } catch (error) {
      this.logger.error(
        `Error getting selected delivery items for order ${purchaseOrderId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Compares total order items vs selected delivery items
   * @param purchaseOrderId - The purchase order ID
   * @returns Promise with comparison data
   */
  async getDeliveryComparison(purchaseOrderId: string) {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('deliveryInitiatedBy', 'fullName email')
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException('Purchase order not found');
      }

      if (
        !purchaseOrder.selectedDeliveryItems ||
        purchaseOrder.selectedDeliveryItems.length === 0
      ) {
        throw new BadRequestException('Delivery has not been initiated for this order');
      }

      // Process total order items
      const totalOrderItems = purchaseOrder.items.map((item) => ({
        itemId: item.itemId.toString(),
        itemName: item.name,
        totalOrderedQuantity: item.quantity,
        unitPrice: item.unitPrice,
        totalOrderedValue: item.quantity * item.unitPrice,
      }));

      // Process selected delivery items
      const selectedDeliveryItems = purchaseOrder.selectedDeliveryItems.map((item) => ({
        itemId: item.itemId.toString(),
        itemName: item.itemName,
        selectedQuantity: item.quantity,
        unitPrice: item.unitPrice,
        selectedValue: item.totalPrice,
      }));

      // Calculate totals
      const totalOrderedItems = totalOrderItems.reduce(
        (sum, item) => sum + item.totalOrderedQuantity,
        0,
      );
      const totalOrderedValue = totalOrderItems.reduce(
        (sum, item) => sum + item.totalOrderedValue,
        0,
      );
      const selectedItems = selectedDeliveryItems.reduce(
        (sum, item) => sum + item.selectedQuantity,
        0,
      );
      const selectedValue = selectedDeliveryItems.reduce(
        (sum, item) => sum + item.selectedValue,
        0,
      );

      return {
        purchaseOrderId: purchaseOrder._id.toString(),
        totalOrderItems,
        selectedDeliveryItems,
        summary: {
          totalOrderedItems,
          totalOrderedValue,
          selectedItems,
          selectedValue,
          differenceItems: totalOrderedItems - selectedItems,
          differenceValue: totalOrderedValue - selectedValue,
        },
      };
    } catch (error) {
      this.logger.error(`Error getting delivery comparison for order ${purchaseOrderId}:`, error);
      throw error;
    }
  }

  /**
   * Confirms delivery reception with observations and evidence
   * @param purchaseOrderId - The purchase order ID
   * @param confirmDeliveryReceptionDto - Confirmation data
   * @param userId - User ID confirming the reception
   * @returns Promise with confirmation result and OTP for delivery person
   */
  async confirmDeliveryReception(
    purchaseOrderId: string,
    confirmDeliveryReceptionDto: ConfirmDeliveryReceptionDto,
    userId: string,
  ) {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('deliveryInitiatedBy', 'fullName email')
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException('Purchase order not found');
      }

      if (
        !purchaseOrder.selectedDeliveryItems ||
        purchaseOrder.selectedDeliveryItems.length === 0
      ) {
        throw new BadRequestException('Delivery has not been initiated for this order');
      }

      if (!confirmDeliveryReceptionDto.itemsMatch) {
        throw new BadRequestException('Items do not match the order. Please verify the delivery.');
      }

      // Generate OTP for delivery person
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now
      const confirmedAt = new Date();

      // Update purchase order with reception confirmation
      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            // Reception confirmation data
            receptionConfirmedAt: confirmedAt,
            receptionConfirmedBy: new Types.ObjectId(userId),
            receptionObservations: confirmDeliveryReceptionDto.observations,
            receptionEvidence: confirmDeliveryReceptionDto.evidenceUrls || [],

            // OTP for delivery person
            // deliveryPersonOtpCode: otpCode,
            deliveryOtpCode: otpCode,
            deliveryPersonOtpGeneratedAt: new Date(),
            deliveryPersonOtpExpiresAt: expiresAt,

            // Update status to indicate reception is confirmed
            //status: 'reception_confirmed',
          },
          { new: true },
        )
        .populate('receptionConfirmedBy', 'fullName email')
        .lean();

      // Emit event for reception confirmation
      this.eventEmitter.emit('purchase-order-history', {
        entityId: new Types.ObjectId(purchaseOrderId),
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.APPROVAL,
        status: HistoryStatus.SUCCESS,
        event: 'DELIVERY_RECEPTION_CONFIRMED',
        metadata: {
          observations: confirmDeliveryReceptionDto.observations,
          evidenceCount: confirmDeliveryReceptionDto.evidenceUrls?.length || 0,
          itemsCount: purchaseOrder.selectedDeliveryItems.length,
        },
      });

      this.logger.log(
        `Delivery reception confirmed for order ${purchaseOrderId} by user ${userId}. OTP generated: ${otpCode}`,
      );

      return {
        success: true,
        message: 'Delivery reception confirmed successfully. OTP generated for delivery person.',
        otpCode,
        expiresAt: expiresAt.toISOString(),
        confirmedAt: confirmedAt.toISOString(),
        confirmedBy: (updatedPurchaseOrder.receptionConfirmedBy as any)?.fullName || 'Unknown',
        observations: confirmDeliveryReceptionDto.observations,
        evidenceCount: confirmDeliveryReceptionDto.evidenceUrls?.length || 0,
        itemsReceived: purchaseOrder.selectedDeliveryItems,
      };
    } catch (error) {
      this.logger.error(`Error confirming delivery reception for order ${purchaseOrderId}:`, error);
      throw error;
    }
  }

  /**
   * Completes delivery using OTP provided by receiver
   * @param purchaseOrderId - The purchase order ID
   * @param otpCode - OTP code provided by receiver
   * @param userId - User ID completing the delivery
   * @returns Promise with completion result
   */
  async completeDeliveryWithOtp(purchaseOrderId: string, otpCode: string, userId: string) {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate('receptionConfirmedBy', 'fullName email')
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException('Purchase order not found');
      }

      if (!purchaseOrder.deliveryPersonOtpCode) {
        throw new BadRequestException('Delivery reception has not been confirmed yet');
      }

      if (
        purchaseOrder.deliveryPersonOtpExpiresAt &&
        new Date() > purchaseOrder.deliveryPersonOtpExpiresAt
      ) {
        throw new BadRequestException('OTP code has expired');
      }

      if (purchaseOrder.deliveryPersonOtpCode !== otpCode) {
        throw new BadRequestException('Invalid OTP code');
      }

      const completedAt = new Date();

      // Update purchase order with delivery completion
      const updatedPurchaseOrder = await this.purchaseOrderModel
        .findByIdAndUpdate(
          purchaseOrderId,
          {
            status: 'delivered',
            deliveredDate: completedAt,
            deliveredBy: new Types.ObjectId(userId),
            deliveryCompletedAt: completedAt,
            deliveryCompletedBy: new Types.ObjectId(userId),
            // Clear OTP data
            deliveryPersonOtpCode: undefined,
            deliveryPersonOtpGeneratedAt: undefined,
            deliveryPersonOtpExpiresAt: undefined,
          },
          { new: true },
        )
        .populate('deliveredBy', 'fullName email')
        .lean();

      // Emit event for delivery completion
      this.eventEmitter.emit('purchase-order-history', {
        entityId: new Types.ObjectId(purchaseOrderId),
        entityType: HistoryEntityType.PURCHASE_ORDER,
        userId: new Types.ObjectId(userId),
        type: HistoryType.APPROVAL,
        status: HistoryStatus.SUCCESS,
        event: 'DELIVERY_COMPLETED_WITH_OTP',
        metadata: {
          completedAt,
          otpVerified: true,
          receptionConfirmedBy: purchaseOrder.receptionConfirmedBy,
        },
      });

      this.logger.log(`Delivery completed with OTP for order ${purchaseOrderId} by user ${userId}`);

      return {
        success: true,
        message: 'Delivery completed successfully',
        completedAt: completedAt.toISOString(),
        completedBy: (updatedPurchaseOrder.deliveredBy as any)?.fullName || 'Unknown',
        deliveryStatus: 'delivered',
      };
    } catch (error) {
      this.logger.error(`Error completing delivery with OTP for order ${purchaseOrderId}:`, error);
      throw error;
    }
  }
}
