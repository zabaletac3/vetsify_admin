import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { PaginationPrePurchaseOrderDto } from '@shared/dtos/pre-purchase-order/pagination-pre-purchase-order.dto';
import { PrePurchaseOrderByIdDto } from '@shared/dtos/pre-purchase-order/pre-purchase-order-by-id.dto';
import { UpdatePrePurchaseOrderDto } from '@shared/dtos/pre-purchase-order/pre-purchase.dto';
import { SubPaginationPrePurchaseOrderDto } from '@shared/dtos/pre-purchase-order/sub-pagination-pre-purchase-order.dto';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';
import { Area, AreaDocument } from '@shared/schemas/area.schema';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { Department, DepartmentDocument } from '@shared/schemas/deparment.schema';
import { Position } from '@shared/schemas/position.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { Product } from '@shared/schemas/product.schema';
import { PurchaseWorkflowHistory } from '@shared/schemas/purchase-work-flow-history.schema';
import { Service } from '@shared/schemas/service.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { DateTime } from 'luxon';
import { Model, PopulateOptions, Types, UpdateQuery } from 'mongoose';

@Injectable()
export class PrePurchaseOrderService {
  constructor(
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(Area.name)
    private readonly areaModel: Model<AreaDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly departmentModel: Model<DepartmentDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   *
   * @param paginationDto - DTO de paginación
   * @param abacFilters - Filtros ABAC
   * @returns PaginationResponseDto<PrePurchaseOrder>
   */
  async findAll(paginationDto: PaginationPrePurchaseOrderDto, abacFilters: AbacFilter) {
    try {
      const { skip = 0, limit = 10, filters } = paginationDto;

      let filter: Record<string, any> = {
        deletedAt: null,
        ...abacFilters,
      };

      // Apply filters if provided
      if (filters) {
        filter = this.applyFilters(filter, filters);
      }

      const searchTerm = filters && filters.search;

      if (searchTerm) {
        // Primero buscar IDs de áreas, usuarios y departamentos que coincidan
        const [matchingAreas, matchingUsers, matchingDepartments, matchingCompanies] =
          await Promise.all([
            // Áreas que coincidan
            this.areaModel
              .find({
                $or: [
                  { name: { $regex: searchTerm, $options: 'i' } },
                  { description: { $regex: searchTerm, $options: 'i' } },
                ],
              })
              .select('_id'),

            // Usuarios que coincidan
            this.userModel
              .find({
                $or: [
                  { fullName: { $regex: searchTerm, $options: 'i' } },
                  { email: { $regex: searchTerm, $options: 'i' } },
                ],
              })
              .select('_id'),

            // Departamentos que coincidan
            this.departmentModel
              .find({
                name: { $regex: searchTerm, $options: 'i' },
              })
              .select('_id'),

            // Empresas que coincidan
            this.companyModel
              .find({
                name: { $regex: searchTerm, $options: 'i' },
              })
              .select('_id'),
          ]);

        // Crear el filtro OR con los IDs encontrados
        filter.$or = [
          // Campos directos del documento
          { title: { $regex: searchTerm, $options: 'i' } },
          { description: { $regex: searchTerm, $options: 'i' } },
          { serial: { $regex: searchTerm, $options: 'i' } },
          { priority: { $regex: searchTerm, $options: 'i' } },
          { status: { $regex: searchTerm, $options: 'i' } },
        ];

        // Agregar IDs de documentos relacionados que coincidan
        if (matchingAreas.length > 0) {
          filter.$or.push({ areaId: { $in: matchingAreas.map((a) => a._id) } });
        }

        if (matchingUsers.length > 0) {
          filter.$or.push({ userResponsibleId: { $in: matchingUsers.map((u) => u._id) } });
        }

        if (matchingDepartments.length > 0) {
          filter.$or.push({ departmentId: { $in: matchingDepartments.map((d) => d._id) } });
        }

        if (matchingCompanies.length > 0) {
          filter.$or.push({ companyId: { $in: matchingCompanies.map((c) => c._id) } });
        }
      }

      const userResponsiblePopulate: PopulateOptions = {
        path: 'userResponsibleId',
        model: User.name,
        select: 'fullName email position',
        populate: {
          path: 'position',
          model: Position.name,
          select: 'name',
        },
      };

      const areaPopulate: PopulateOptions = {
        path: 'areaId',
        model: Area.name,
        select: 'name description',
      };

      const [prePurchaseOrders, total] = await Promise.all([
        this.prePurchaseOrderModel
          .find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate(userResponsiblePopulate)
          .populate(areaPopulate)
          .populate('departmentId', 'name')
          .populate('companyId', 'name')
          .populate('purchaseRequestId', 'title status')
          .populate({
            path: 'documentUrls',
            model: 'Document',
          })
          .lean(),
        this.prePurchaseOrderModel.countDocuments(filter),
      ]);

      return paginateDataUtil(prePurchaseOrders, total, paginationDto, true);
    } catch (error) {
      console.log('ERROR', error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Obtiene una pre-orden de compra por su ID
   * @param id - ID de la pre-orden de compra
   * @param companyId - ID de la compañía
   * @param subPaginationDto - DTO de paginación
   * @param abacFilters - Filtros ABAC
   * @returns PrePurchaseOrderByIdDto
   */
  async findById(
    id: string,
    companyId: string,
    subPaginationDto: SubPaginationPrePurchaseOrderDto,
    abacFilters: AbacFilter,
  ): Promise<PrePurchaseOrderByIdDto> {
    try {
      const {
        itemLimit = 10,
        itemSkip = 0,
        itemText = '',
        historyLimit = 10,
        historySkip = 0,
        documentLimit = 10,
        documentSkip = 0,
        searchDocument,
        searchHistory,
      } = subPaginationDto;

      if (!Types.ObjectId.isValid(id)) {
        throw new HttpException('Invalid ID format', HttpStatus.BAD_REQUEST);
      }

      if (!companyId) {
        throw new HttpException('companyId is required', HttpStatus.BAD_REQUEST);
      }

      if (!Types.ObjectId.isValid(companyId)) {
        throw new HttpException('Invalid company ID format', HttpStatus.BAD_REQUEST);
      }

      const filter: Record<string, any> = {
        _id: new Types.ObjectId(id),
        deletedAt: null,
        companyId: new Types.ObjectId(companyId),
        ...abacFilters,
      };

      // const totalHistory = await this.purchaseWorkflowHistoryModel.countDocuments({
      //   entityId: new Types.ObjectId(id),
      // });

      const totalHistory = await this.prePurchaseOrderModel.findById(id).select('history').lean();

      const totalDocuments = await this.prePurchaseOrderModel
        .findById(id)
        .select('documentUrls')
        .lean();

      const documentPopulateOptions: PopulateOptions = {
        path: 'documentUrls',
        model: 'Document',
        options: {
          skip: documentSkip,
          limit: documentLimit,
        },
      };

      // Agregar filtro de búsqueda por nombre si se proporciona searchDocument
      if (searchDocument && searchDocument.trim() !== '') {
        documentPopulateOptions.match = {
          $or: [
            { name: { $regex: searchDocument.trim(), $options: 'i' } },
            { description: { $regex: searchDocument.trim(), $options: 'i' } },
          ],
        };
      }

      const historyPopulateOptions: PopulateOptions = {
        path: 'history',
        model: PurchaseWorkflowHistory.name,
        options: {
          skip: historySkip,
          limit: historyLimit,
          sort: { timestamp: -1 },
        },
        populate: {
          path: 'userId',
          model: User.name,
          select: 'fullName',
          populate: {
            path: 'position',
            model: Position.name,
            select: 'name',
          },
        },
      };

      if (searchHistory && searchHistory.trim() !== '') {
        historyPopulateOptions.match = {
          $or: [
            { event: { $regex: searchHistory.trim(), $options: 'i' } },
            { 'userId.fullName': { $regex: searchHistory.trim(), $options: 'i' } },
            { type: { $regex: searchHistory.trim(), $options: 'i' } },
            { status: { $regex: searchHistory.trim(), $options: 'i' } },
          ],
        };
      }

      const prePurchaseOrder = await this.prePurchaseOrderModel
        .findOne(filter)
        .populate({
          path: 'userResponsibleId',
          model: User.name,
          select: 'fullName email position',
          populate: {
            path: 'position',
            model: Position.name,
            select: 'name',
            match: {
              companyId: new Types.ObjectId(companyId),
            },
          },
        })
        .populate('areaId', 'name')
        .populate('departmentId', 'name')
        .populate('companyId', 'name')
        .populate('purchaseRequestId', 'title status')
        .populate('approvalsBy', 'fullName email')
        .populate('requestBy', 'fullName email')
        .populate('quotationIds', 'supplierId totalAmount status')
        .populate(documentPopulateOptions)
        .populate(historyPopulateOptions)
        .populate({
          path: 'items.idProduct',
          model: Product.name,
          match: {
            $or: [
              { name: { $regex: itemText, $options: 'i' } },
              { description: { $regex: itemText, $options: 'i' } },
            ],
          },
          select: 'name description lastPurchaseDate lastPurchasePrice images',
        })
        .populate({
          path: 'items.idService',
          model: Service.name,
          match: {
            $or: [
              { name: { $regex: itemText, $options: 'i' } },
              { description: { $regex: itemText, $options: 'i' } },
            ],
          },
          select: 'name description lastPurchaseDate lastPurchasePrice images',
        })
        .lean();

      if (!prePurchaseOrder) {
        throw new HttpException('Pre-purchase order not found', HttpStatus.NOT_FOUND);
      }

      prePurchaseOrder.items = prePurchaseOrder.items.filter(
        (item) => (item.idProduct && !item.idService) || (item.idService && !item.idProduct),
      );

      const itemsPaginated = paginateDataUtil(
        prePurchaseOrder.items,
        prePurchaseOrder.items.length,
        {
          limit: itemLimit,
          skip: itemSkip,
        },
        false,
      );

      return {
        ...prePurchaseOrder,
        items: itemsPaginated.items,
        totalItems: itemsPaginated.total,
        totalItemsPage: itemsPaginated.totalPages,
        totalHistory: totalHistory?.history?.length || 0,
        totalHistoryPage: Math.ceil(totalHistory?.history?.length || 0 / historyLimit),
        totalDocuments: totalDocuments?.documentUrls?.length || 0,
        totalDocumentsPage: Math.ceil(prePurchaseOrder.documentUrls?.length || 0 / documentLimit),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Obtiene el resumen de pre-órdenes con conteos totales y de los últimos 30 minutos
   *
   * @description
   * Calcula el total de pre-órdenes y el número de pre-órdenes creadas en los últimos 30 minutos
   * basado en la zona horaria de Colombia (America/Bogota) usando Luxon para manejo preciso de fechas.
   * Aplica filtros ABAC según los permisos del usuario autenticado.
   *
   * @param abacFilters - Filtros ABAC aplicados según los permisos del usuario
   * @returns Promise con el resumen de pre-órdenes incluyendo totales y rango de tiempo
   *
   * @throws {HttpException} Error 400 si ocurre algún problema en la consulta
   *
   * @example
   * ```typescript
   * const summary = await prePurchaseOrderService.getOrdersSummary(abacFilters);
   * console.log(summary.totalOrders); // 150
   * console.log(summary.totalLastPrePurchaseOrders); // 3
   * ```
   */
  async getOrdersSummary(abacFilters: AbacFilter) {
    try {
      // Obtener la fecha actual en zona horaria de Colombia (America/Bogota)
      const nowColombia = DateTime.now().setZone('America/Bogota');
      const thirtyMinutesAgoColombia = nowColombia.minus({ minutes: 30 });

      // Convertir a UTC para consultas en la base de datos
      const nowUTC = nowColombia.toUTC();
      const thirtyMinutesAgoUTC = thirtyMinutesAgoColombia.toUTC();

      // Construir filtro base aplicando ABAC y excluyendo registros eliminados
      const baseFilter: Record<string, any> = {
        deletedAt: null,
        ...abacFilters,
      };

      // Construir filtro para los últimos 30 minutos
      const last30MinutesFilter: Record<string, any> = {
        ...baseFilter,
        createdAt: {
          $gte: thirtyMinutesAgoUTC.toJSDate(),
        },
      };

      // Ejecutar consultas en paralelo para optimizar rendimiento
      const [totalOrders, totalLastPrePurchaseOrders] = await Promise.all([
        this.prePurchaseOrderModel.countDocuments(baseFilter),
        this.prePurchaseOrderModel.countDocuments(last30MinutesFilter),
      ]);

      return {
        totalOrders,
        totalLastPrePurchaseOrders,
        timeRange: {
          from: thirtyMinutesAgoUTC.toJSDate(),
          to: nowUTC.toJSDate(),
          timezone: 'America/Bogota (UTC-5)',
        },
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   *
   * @param id - ID de la pre-orden de compra
   * @param updatePrePurchaseOrderDto - DTO de actualización de pre-orden de compra
   * @param user - ID del usuario
   * @returns PrePurchaseOrder
   */
  async update(id: string, updatePrePurchaseOrderDto: UpdatePrePurchaseOrderDto, user?: string) {
    try {
      let eventMessage = 'PRE_PURCHASE_ORDER_UPDATED';

      const prePurchaseOrder = await this.prePurchaseOrderModel.findById(id).lean();

      if (!prePurchaseOrder) {
        throw new HttpException('Pre-purchase order not found', HttpStatus.NOT_FOUND);
      }

      const updateQuery: UpdateQuery<PrePurchaseOrderDocument> = { ...updatePrePurchaseOrderDto };

      if (updatePrePurchaseOrderDto.removeQuotationIds?.length) {
        const prePurchaseOrder = await this.prePurchaseOrderModel.findById(id).lean();

        if (!prePurchaseOrder) {
          throw new HttpException('Pre-purchase order not found', HttpStatus.NOT_FOUND);
        }

        const quotationIdsInOrder = (prePurchaseOrder.quotationIds ?? []).map((q) => q.toString());

        const invalidQuotationIds = updatePrePurchaseOrderDto.removeQuotationIds.filter(
          (idToRemove) => !quotationIdsInOrder.includes(idToRemove),
        );

        if (invalidQuotationIds.length > 0) {
          throw new HttpException(
            `The following quotations are not part of the pre-purchase order and cannot be removed: ${invalidQuotationIds.join(
              ', ',
            )}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        eventMessage = `QUOTATION_REMOVED_FROM_PRE_PURCHASE_ORDER`;

        updateQuery.$pull = {
          quotationIds: { $in: updatePrePurchaseOrderDto.removeQuotationIds },
        };
      }

      if (updatePrePurchaseOrderDto.addOrremoveDocumentUrls) {
        const { action, documentUrl } = updatePrePurchaseOrderDto.addOrremoveDocumentUrls;

        if (action === AddOrRemoveQuery.ADD) {
          if (!updateQuery.$addToSet) updateQuery.$addToSet = {};

          if (!updateQuery.$addToSet.documentUrls)
            updateQuery.$addToSet.documentUrls = { $each: [] };

          updateQuery.$addToSet.documentUrls.$each.push(documentUrl);
        }

        if (action === AddOrRemoveQuery.REMOVE) {
          const exists = prePurchaseOrder.documentUrls.some(
            (url) => url.toString() === documentUrl,
          );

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

      const updatedPrePurchaseOrder = await this.prePurchaseOrderModel.findByIdAndUpdate(
        id,
        updateQuery,
        {
          new: true,
        },
      );

      this.eventEmitter.emit('pre-purchase-order-history', {
        entityId: updatedPrePurchaseOrder._id,
        entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
        userId: new Types.ObjectId(user),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: eventMessage,
      });

      return updatedPrePurchaseOrder;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  // UTILS
  /**
   * Aplica filtros a la consulta
   * @param filter - Filtro
   * @param filters - Filtros
   * @returns Filtro
   */
  private applyFilters(filter: Record<string, any>, filters: any) {
    // Status filter
    if (filters.status) {
      filter.status = filters.status;
    }

    // Priority filter (if you have a priority field in your schema)
    if (filters.priority) {
      filter.priority = { $regex: filters.priority, $options: 'i' };
    }

    // User responsible filter
    if (filters.userResponsibleId) {
      filter.userResponsibleId = new Types.ObjectId(filters.userResponsibleId);
    }

    // Area filter
    if (filters.areaId) {
      filter.areaId = new Types.ObjectId(filters.areaId);
    }

    // Department filter
    if (filters.departmentId) {
      filter.departmentId = new Types.ObjectId(filters.departmentId);
    }

    // Company filter
    if (filters.companyId) {
      filter.companyId = new Types.ObjectId(filters.companyId);
    }

    // Text search filters
    if (filters.title) {
      filter.title = { $regex: filters.title, $options: 'i' };
    }

    if (filters.description) {
      filter.description = { $regex: filters.description, $options: 'i' };
    }

    if (filters.serial) {
      filter.serial = { $regex: filters.serial, $options: 'i' };
    }

    // Date range filters
    if (filters.startDate || filters.endDate) {
      filter.createdAt = {};
      if (filters.startDate) {
        filter.createdAt.$gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        filter.createdAt.$lte = new Date(filters.endDate);
      }
    }

    // Items count filters
    if (filters.minItems !== undefined || filters.maxItems !== undefined) {
      filter['items'] = {};
      if (filters.minItems !== undefined) {
        filter['items'].$gte = filters.minItems;
      }
      if (filters.maxItems !== undefined) {
        filter['items'].$lte = filters.maxItems;
      }
    }

    return filter;
  }
}
