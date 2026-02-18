import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import {
  CreatePurchaseOrderDto,
  CreatePurchaseOrderItemDto,
} from '@shared/dtos/purchase-order/create-purchase-order.dto';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import { PurchaseOrderItemStatus, PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import { ItemModel, ItemType } from '@shared/enum/quotations.enum';
import { SupplierStatus } from '@shared/enum/supplier.enum';
import { Area } from '@shared/schemas/area.schema';
import { Company } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { PrePurchaseOrder } from '@shared/schemas/pre-purchase-order.schema';
import { Product } from '@shared/schemas/product.schema';
import { ItemSnapshot, PurchaseOrder } from '@shared/schemas/purchase-order.schema';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { Quotation } from '@shared/schemas/quotation.schema';
import { Service } from '@shared/schemas/service.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { Types, Model } from 'mongoose';

/**
 * Interfaz para el resultado de validación de item
 */
interface ValidatedItem {
  itemData: any;
  snapshot: ItemSnapshot;
}

/**
 * Interfaz para el resumen calculado
 */
interface CalculatedSummary {
  subtotal: number;
  totalDiscount: number;
  taxExemptAmount: number;
  taxableBase: number;
  taxAmount: number;
  taxRate: number;
  shippingCost: number;
  total: number;
}

@Injectable()
export class CreatePurchaseOrderService {
  private readonly logger = new Logger(CreatePurchaseOrderService.name);

  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(PurchaseRequest.name)
    private readonly purchaseRequestModel: Model<PurchaseRequest>,
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<Quotation>,
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<Service>,
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrder>,
    @InjectModel(Department.name)
    private readonly departmentModel: Model<Department>,
    @InjectModel(Area.name)
    private readonly areaModel: Model<Area>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(
    createPurchaseOrderDto: CreatePurchaseOrderDto,
    userId?: string,
  ): Promise<PurchaseOrder> {
    this.logger.log(
      `Iniciando creación de Purchase Order para companyId: ${createPurchaseOrderDto.companyId}`,
    );

    try {
      this.validateTaxRates(createPurchaseOrderDto.items);

      await this.validateRelatedEntities(createPurchaseOrderDto);

      const validatedItems = await this.buildItemSnapshots(
        createPurchaseOrderDto.items,
        createPurchaseOrderDto.prePurchaseOrderId,
      );

      const summary = this.calculateSummary(
        validatedItems.map((vi) => vi.snapshot),
        createPurchaseOrderDto.shippingCost || 0,
      );

      const purchaseOrderData = this.buildPurchaseOrderDocument(
        createPurchaseOrderDto,
        validatedItems.map((vi) => vi.snapshot),
        summary,
        userId,
      );

      const createdPurchaseOrder = new this.purchaseOrderModel(purchaseOrderData);
      const savedPurchaseOrder = await createdPurchaseOrder.save();

      this.logger.log(
        `Purchase Order creada exitosamente: ${savedPurchaseOrder._id} (${savedPurchaseOrder.serial})`,
      );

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

      if (savedPurchaseOrder.status === PurchaseOrderStatus.approved) {
        this.eventEmitter.emit('purchase-order.approved', savedPurchaseOrder._id.toString());
      }

      //   return savedPurchaseOrder;
      return savedPurchaseOrder;
    } catch (error) {
      this.logger.error(`Error creando Purchase Order: ${error.message}`, error.stack);

      // Si es una HttpException ya formateada, re-lanzarla
      if (error instanceof HttpException) {
        throw error;
      }

      // Si es otro tipo de error, envolverlo
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Error al crear la orden de compra',
          error: error.message,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Valida la existencia de todas las entidades relacionadas
   *
   * POR QUÉ: Asegurar integridad referencial antes de crear la orden
   * PARA QUÉ: Evitar órdenes con referencias inválidas
   *
   * @param dto - DTO con los IDs a validar
   * @throws HttpException si alguna entidad no existe
   */
  private async validateRelatedEntities(dto: CreatePurchaseOrderDto): Promise<void> {
    const validations: Promise<void>[] = [];

    // Validar Company
    validations.push(
      (async () => {
        const company = await this.companyModel.exists({ _id: dto.companyId });

        if (!company) {
          throw new HttpException(
            `Company with ID ${dto.companyId} not found`,
            HttpStatus.NOT_FOUND,
          );
        }
      })(),
    );

    // Validar Supplier
    validations.push(
      (async () => {
        const supplier = await this.supplierModel.findById(dto.selectedSupplierId, {
          _id: 1,
          companyId: 1,
          state: 1,
        });

        if (!supplier) {
          throw new HttpException(
            `Supplier with ID ${dto.selectedSupplierId} not found`,
            HttpStatus.NOT_FOUND,
          );
        }

        if (supplier.state !== SupplierStatus.ACTIVE) {
          throw new HttpException(
            `Supplier with ID ${dto.selectedSupplierId} is not active`,
            HttpStatus.BAD_REQUEST,
          );
        }

        if (supplier.companyId.toString() !== dto.companyId.toString()) {
          throw new HttpException(
            `Supplier with ID ${dto.selectedSupplierId} does not belong to company with ID ${dto.companyId}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      })(),
    );

    validations.push(
      (async () => {
        const department = await this.departmentModel.findById(dto.responsibleDepartment, {
          _id: 1,
          companyId: 1,
        });

        if (!department) {
          throw new HttpException(
            `Department with ID ${dto.responsibleDepartment} not found`,
            HttpStatus.NOT_FOUND,
          );
        }

        if (department.companyId.toString() !== dto.companyId.toString()) {
          throw new HttpException(
            `Department with ID ${dto.responsibleDepartment} does not belong to company with ID ${dto.companyId}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      })(),
    );

    if (dto.areaId) {
      validations.push(
        (async () => {
          const area = await this.areaModel.findById(dto.areaId, {
            _id: 1,
            companyId: 1,
          });

          if (!area) {
            throw new HttpException(`Area with ID ${dto.areaId} not found`, HttpStatus.NOT_FOUND);
          }

          if (area.companyId.toString() !== dto.companyId.toString()) {
            throw new HttpException(
              `Area with ID ${dto.areaId} does not belong to company with ID ${dto.companyId}`,
              HttpStatus.BAD_REQUEST,
            );
          }
        })(),
      );
    }

    // Validar Purchase Request (si existe)
    if (dto.prePurchaseOrderId) {
      validations.push(
        (async () => {
          const pr = await this.prePurchaseOrderModel.findById(dto.prePurchaseOrderId, {
            _id: 1,
            companyId: 1,
          });

          if (!pr) {
            throw new HttpException(
              `Pre Purchase Order with ID ${dto.prePurchaseOrderId} not found`,
              HttpStatus.NOT_FOUND,
            );
          }

          if (pr.companyId.toString() !== dto.companyId.toString()) {
            throw new HttpException(
              `Pre Purchase Order with ID ${dto.prePurchaseOrderId} does not belong to company with ID ${dto.companyId}`,
              HttpStatus.BAD_REQUEST,
            );
          }
        })(),
      );
    }

    // Validar Purchase Request (si existe)
    if (dto.purchaseRequestId) {
      validations.push(
        (async () => {
          const pr = await this.purchaseRequestModel.findById(dto.purchaseRequestId, {
            _id: 1,
            companyId: 1,
          });

          if (!pr) {
            throw new HttpException(
              `Purchase Request with ID ${dto.purchaseRequestId} not found`,
              HttpStatus.NOT_FOUND,
            );
          }

          if (pr.companyId.toString() !== dto.companyId.toString()) {
            throw new HttpException(
              `Purchase Request with ID ${dto.purchaseRequestId} does not belong to company with ID ${dto.companyId}`,
              HttpStatus.BAD_REQUEST,
            );
          }
        })(),
      );
    }

    // Validar Quotation (si existe)
    if (dto.quotationId) {
      validations.push(
        (async () => {
          const quotation = await this.quotationModel.findById(dto.quotationId, {
            _id: 1,
            companyId: 1,
          });

          if (!quotation) {
            throw new HttpException(
              `Quotation with ID ${dto.quotationId} not found`,
              HttpStatus.NOT_FOUND,
            );
          }

          if (quotation.companyId.toString() !== dto.companyId.toString()) {
            throw new HttpException(
              `Quotation with ID ${dto.quotationId} does not belong to company with ID ${dto.companyId}`,
              HttpStatus.BAD_REQUEST,
            );
          }
        })(),
      );
    }

    await Promise.all(validations);
    this.logger.log('Related entities validation completed successfully');
  }

  /**
   * Construye los ItemSnapshots completos a partir de IDs y cantidades
   *
   * POR QUÉ: El frontend solo conoce IDs - el backend tiene la verdad de los datos
   * PARA QUÉ: Mantener snapshots inmutables con datos completos al momento de la orden
   *
   * @param items - Array de items simplificados del frontend
   * @returns Promise con array de items validados y sus snapshots
   * @throws HttpException si algún item no existe o es inválido
   */
  private async buildItemSnapshots(
    items: CreatePurchaseOrderItemDto[],
    prePurchaseOrderId: string,
  ): Promise<ValidatedItem[]> {
    this.logger.log(`Building snapshots for ${items.length} items`);

    this.validateNoDuplicateItems(items);

    const snapshotPromises = items.map((item) =>
      this.buildSingleItemSnapshot(item, prePurchaseOrderId),
    );

    const validatedItems = await Promise.all(snapshotPromises);

    this.logger.log(`${validatedItems.length} snapshots built successfully`);

    return validatedItems;
  }

  /**
   * Construye un snapshot individual de un item
   *
   * LÓGICA:
   * 1. Determinar el modelo correcto según itemModel
   * 2. Buscar el item en la base de datos
   * 3. Validar su existencia
   * 4. Construir el snapshot con datos inmutables
   * 5. Calcular subtotal del item
   *
   * @param item - Item simplificado del DTO
   * @returns Promise con item validado y snapshot construido
   */
  private async buildSingleItemSnapshot(
    item: CreatePurchaseOrderItemDto,
    prePurchaseOrderId: string,
  ): Promise<ValidatedItem> {
    // Obtener la PrePurchaseOrder con sus items
    const prePurchaseOrder = await this.prePurchaseOrderModel.findById(prePurchaseOrderId, {
      _id: 1,
      companyId: 1,
      items: 1,
    });

    if (!prePurchaseOrder) {
      throw new HttpException(
        `PrePurchaseOrder with ID ${prePurchaseOrderId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }

    const prePurchaseOrderItems = prePurchaseOrder.items;

    // Determinar el modelo correcto
    const model = this.getModelByType(item.itemType);

    // Buscar el item en la base de datos
    const itemData = await model.findById(item.itemId).lean<{
      _id: Types.ObjectId;
      name?: string;
      description?: string;
      images?: string[];
      imageUrls?: string[];
      isActive?: boolean;
      [key: string]: any;
    }>();

    if (!itemData) {
      throw new HttpException(
        `Item type ${item.itemType} with ID ${item.itemId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }

    // Buscar el item correspondiente en la PrePurchaseOrder
    // Comparar usando idProduct o idService según el tipo
    const matchingPrePurchaseItem = prePurchaseOrderItems.find((prItem: any) => {
      if (item.itemType === ItemType.PRODUCT && prItem.idProduct) {
        return prItem.idProduct.toString() === item.itemId.toString();
      } else if (item.itemType === ItemType.SERVICE && prItem.idService) {
        return prItem.idService.toString() === item.itemId.toString();
      }

      return false;
    });

    if (!matchingPrePurchaseItem) {
      this.logger.error(
        `Item not found in PrePurchaseOrder. Looking for ${item.itemType} with ID: ${item.itemId}`,
      );
      throw new HttpException(
        `Item with ID ${item.itemId} (${item.itemType}) is not part of the PrePurchaseOrder ${prePurchaseOrderId}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Calcular la cantidad disponible para crear Purchase Orders
    // Cantidad aprobada - cantidad ya asignada a otras Purchase Orders
    const quantityAlreadyInPOs = matchingPrePurchaseItem.purchaseOrderIds?.length || 0;
    const quantityApproved =
      matchingPrePurchaseItem.quantityApproved || matchingPrePurchaseItem.quantity;
    const availableQuantity = quantityApproved - quantityAlreadyInPOs;

    // Validar que la cantidad solicitada no supere la disponible
    if (item.quantity > availableQuantity) {
      throw new HttpException(
        `Item ${item.itemId} has requested quantity ${item.quantity} which exceeds available quantity ${availableQuantity} (Approved: ${quantityApproved}, Already in POs: ${quantityAlreadyInPOs})`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validar que el item está activo (opcional)
    if (itemData.hasOwnProperty('isActive') && !itemData.isActive) {
      throw new HttpException(
        `Item ${itemData.name || item.itemId} is inactive and cannot be included`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Construir el snapshot
    const unitPrice = item.unitPrice ?? 0;
    const taxRate = item.taxRate ?? 0;
    const subTotalPerItem = unitPrice * item.quantity;

    const snapshot: ItemSnapshot = {
      type: item.itemType,
      itemId: new Types.ObjectId(item.itemId),
      itemModel: item.itemType === ItemType.PRODUCT ? ItemModel.PRODUCT : ItemModel.SERVICE,
      name: itemData.name || 'No name',
      description: itemData.description || '',
      unitPrice,
      quantity: item.quantity,
      quantityPendingReceipt: item.quantity,
      quantityReceived: 0,
      quantityPendingDelivery: item.quantity,
      quantityDelivered: 0,
      taxRate,
      subTotalPerItem,
      snapshotDate: new Date(),
      images: itemData.images || itemData.imageUrls || [],
      status: PurchaseOrderItemStatus.PENDING,
    };

    this.logger.debug(
      `Snapshot built for item ${itemData.name} (${item.itemType}): quantity=${item.quantity}, available=${availableQuantity}`,
    );

    return { itemData, snapshot };
  }

  /**
   * Obtiene el modelo de Mongoose correcto según el tipo de item
   *
   * @param itemType - Tipo de item (Product, Service, Supply, etc.)
   * @returns Modelo de Mongoose correspondiente
   * @throws HttpException si el tipo no es soportado
   */
  private getModelByType(itemType: ItemType): Model<any> {
    const modelMap = {
      [ItemType.PRODUCT]: this.productModel,
      [ItemType.SERVICE]: this.serviceModel,
    };

    const model = modelMap[itemType];

    if (!model) {
      throw new HttpException(`Item type ${itemType} not supported`, HttpStatus.BAD_REQUEST);
    }

    return model;
  }

  /**
   * Calcula el summary financiero completo de la orden
   *
   * ALGORITMO:
   * 1. Calcular subtotal (suma de todos los subTotalPerItem)
   * 2. Identificar items exentos de IVA (taxRate = 0)
   * 3. Calcular base imponible (items con IVA)
   * 4. Calcular monto total de IVA
   * 5. Determinar tasa de IVA promedio
   * 6. Sumar costo de envío
   * 7. Calcular total final
   *
   * @param items - Array de ItemSnapshots con precios calculados
   * @param shippingCost - Costo de envío
   * @returns Objeto con todos los valores del summary
   */
  private calculateSummary(items: ItemSnapshot[], shippingCost: number = 0): CalculatedSummary {
    // Subtotal: suma de todos los subTotalPerItem
    const subtotal = items.reduce((sum, item) => sum + item.subTotalPerItem, 0);

    // Items exentos de IVA (taxRate = 0)
    const taxExemptAmount = items
      .filter((item) => !item.taxRate || item.taxRate === 0)
      .reduce((sum, item) => sum + item.subTotalPerItem, 0);

    // Base imponible (items con IVA)
    const taxableBase = items
      .filter((item) => item.taxRate && item.taxRate > 0)
      .reduce((sum, item) => sum + item.subTotalPerItem, 0);

    // Calcular IVA total
    const taxAmount = items
      .filter((item) => item.taxRate && item.taxRate > 0)
      .reduce((sum, item) => {
        const itemTax = (item.subTotalPerItem * item.taxRate) / 100;

        return sum + itemTax;
      }, 0);

    // Tasa de IVA promedio ponderada
    let taxRate = 0;

    if (taxableBase > 0) {
      taxRate = (taxAmount / taxableBase) * 100;
    }

    // Total final
    const total = subtotal + taxAmount + shippingCost;

    // Descuento total (por ahora 0, se puede extender en el futuro)
    const totalDiscount = 0;

    const summary: CalculatedSummary = {
      subtotal: Math.round(subtotal * 100) / 100, // Redondear a 2 decimales
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      taxExemptAmount: Math.round(taxExemptAmount * 100) / 100,
      taxableBase: Math.round(taxableBase * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      taxRate: Math.round(taxRate * 100) / 100,
      shippingCost: Math.round(shippingCost * 100) / 100,
      total: Math.round(total * 100) / 100,
    };

    this.logger.debug(`Summary calculado: ${JSON.stringify(summary)}`);

    return summary;
  }

  /**
   * Construye el documento final de Purchase Order para guardar en DB
   *
   * @param dto - DTO original del request
   * @param items - Array de ItemSnapshots construidos
   * @param summary - Summary financiero calculado
   * @param userId - ID del usuario creador
   * @returns Objeto listo para crear el documento de Mongoose
   */
  private buildPurchaseOrderDocument(
    dto: CreatePurchaseOrderDto,
    items: ItemSnapshot[],
    summary: CalculatedSummary,
    userId?: string,
  ): Partial<PurchaseOrder> {
    const toObjectId = (id?: string) => (id ? new Types.ObjectId(id) : undefined);
    const toObjectIdArray = (ids?: string[]) => ids?.map((id) => new Types.ObjectId(id));

    let approvedBy: Types.ObjectId | undefined;
    let approvedDate: Date | undefined;

    if (dto.status === PurchaseOrderStatus.approved) {
      approvedBy = toObjectId(userId);
      approvedDate = new Date();
    }

    return {
      // Campos directos del DTO
      currency: dto.currency,
      paymentMethod: dto.paymentMethod,
      paymentType: dto.paymentType,
      creditDays: dto.creditDays,
      paymentDate: dto.paymentDate,
      paymentTerms: dto.paymentTerms,
      status: dto.status,
      priority: dto.priority,
      estimatedDelivery: dto.estimatedDelivery,
      deliveryAddress: dto.deliveryAddress,
      additionalTermsAndConditions: dto.additionalTermsAndConditions,
      requiresAnalysis: dto.requiresAnalysis,
      budgetAmount: dto.budgetAmount,

      // ObjectIds required
      companyId: new Types.ObjectId(dto.companyId),
      selectedSupplierId: new Types.ObjectId(dto.selectedSupplierId),

      // ObjectIds optional
      purchaseRequestId: toObjectId(dto.purchaseRequestId),
      prePurchaseOrderId: toObjectId(dto.prePurchaseOrderId),
      quotationId: toObjectId(dto.quotationId),
      areaId: toObjectId(dto.areaId),
      responsibleDepartment: toObjectId(dto.responsibleDepartment),

      // Arrays of ObjectIds
      signatureBy: toObjectIdArray(dto.signatureBy),
      paymentSupportDocuments: toObjectIdArray(dto.paymentSupportDocuments),

      // Calculated data
      items,
      summary,
      totalAmount: summary.total,
      taxes: summary.taxAmount,

      // User and dates
      createdBy: toObjectId(userId),
      requestBy: toObjectId(userId),
      orderDate: new Date(),

      // Initial states
      isDelivered: false,
      notificationsSupplierRequestSent: false,
      lastDeliveryOfItemsCompleted: false,
      approvedBy,
      approvedDate,
    };
  }

  private validateNoDuplicateItems(items: CreatePurchaseOrderItemDto[]): void {
    const seen = new Set<string>();
    const duplicates = new Set<string>();

    items.forEach((item) => {
      const key = `${item.itemType}:${item.itemId}`;

      if (seen.has(key)) {
        duplicates.add(item.itemId);
      } else {
        seen.add(key);
      }
    });

    if (duplicates.size > 0) {
      const duplicateIds = Array.from(duplicates).join(', ');

      this.logger.error(`Duplicate items detected: ${duplicateIds}`);

      throw new HttpException(`Item ${duplicateIds} is duplicated`, HttpStatus.BAD_REQUEST);
    }

    this.logger.debug(`No duplicate items found. All ${items.length} items are unique`);
  }

  private validateTaxRates(items: CreatePurchaseOrderItemDto[]): void {
    const VALID_TAX_RATES = [0, 5, 19];

    items.forEach((item, index) => {
      if (item.taxRate !== undefined && !VALID_TAX_RATES.includes(item.taxRate)) {
        throw new HttpException(
          `Item ${item.itemId} has invalid tax rate: ${item.taxRate}%. Valid rates are: ${VALID_TAX_RATES.join(', ')}%`,
          HttpStatus.BAD_REQUEST,
        );
      }
    });
  }
}
