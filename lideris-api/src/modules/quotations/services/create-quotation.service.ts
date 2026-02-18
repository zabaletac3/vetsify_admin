import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { CreateQuotationDto } from '@shared/dtos/quotes/quotations.dto';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { Model, Types } from 'mongoose';

@Injectable()
export class CreateQuotationService {
  private readonly MAX_QUOTATION_NUMBER = 3;

  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<QuotationDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Supplier.name) private readonly supplierModel: Model<SupplierDocument>,
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(dto: CreateQuotationDto, user: string): Promise<QuotationDocument> {
    try {
      if (!user) throw new NotFoundException('User token not found');

      const quotation = new this.quotationModel(dto);

      quotation.createdBy = new Types.ObjectId(user);

      await Promise.all([
        this.companyExist(dto.companyId),
        this.checkQuotationNumbersOnPrePurchaseOrder(dto.prePurchaseOrderId),
        this.supplierExist(dto.supplierId),
        this.prePurchaseOrderExist(dto.prePurchaseOrderId),
      ]);

      await quotation.save();

      await this.prePurchaseOrderModel.findByIdAndUpdate(
        dto.prePurchaseOrderId,
        { $push: { quotationIds: quotation._id } },
        { new: true },
      );

      this.eventEmitter.emit(
        'new-preorder-quoation-created',
        quotation._id.toString(),
        QuotationStatus.PENDING,
      );

      // Emitir el evento de creacion de la cotizacion
      this.eventEmitter.emit('pre-purchase-order-history', {
        entityId: dto.prePurchaseOrderId,
        entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
        userId: quotation.createdBy,
        type: HistoryType.NEW,
        status: HistoryStatus.SUCCESS,
        event: 'QUOTATION_CREATED',
      });

      return quotation;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   *
   * @param prePurchaseOrderId - The ID of the pre-purchase order to check
   * @returns void
   * @throws HttpException if the maximum number of quotations is reached
   */
  private async checkQuotationNumbersOnPrePurchaseOrder(prePurchaseOrderId: string): Promise<void> {
    try {
      const quotations = await this.quotationModel
        .countDocuments({ prePurchaseOrderId, deletedAt: null })
        .exec();

      if (quotations >= this.MAX_QUOTATION_NUMBER) {
        throw new BadRequestException('MAXIMUM_NUMBER_OF_QUOTATIONS_REACHED');
      }
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Checks if the company exists in the database
   * @param companyId - The ID of the company to check
   * @returns True if the company exists, false otherwise
   * @throws HttpException if the company is not found
   */
  private async companyExist(companyId: string): Promise<boolean> {
    try {
      const company = await this.companyModel.exists({ _id: companyId }).lean();

      if (!company) throw new NotFoundException('Company not found');

      return true;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Checks if the supplier exists in the database
   * @param supplierId - The ID of the supplier to check
   * @returns True if the supplier exists, false otherwise
   * @throws HttpException if the supplier is not found
   */
  private async supplierExist(supplierId: string): Promise<boolean> {
    try {
      const supplier = await this.supplierModel.exists({ _id: supplierId }).lean();

      if (!supplier) throw new NotFoundException('Supplier not found');

      return true;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Checks if the pre-purchase order exists in the database
   * @param prePurchaseOrderId - The ID of the pre-purchase order to check
   * @returns True if the pre-purchase order exists, false otherwise
   * @throws HttpException if the pre-purchase order is not found
   */
  private async prePurchaseOrderExist(prePurchaseOrderId: string): Promise<boolean> {
    try {
      const prePurchaseOrder = await this.prePurchaseOrderModel
        .exists({ _id: prePurchaseOrderId })
        .lean();

      if (!prePurchaseOrder) throw new NotFoundException('Pre-purchase order not found');

      return true;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
