import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { JobType } from '@shared/constants/queue.constants';
import { ApproveQuotationDto } from '@shared/dtos/quotes/quotations.dto';
import { HistoryEntityType, HistoryStatus, HistoryType } from '@shared/enum/generic.enum';
import { PrePurchaseOrderStatus } from '@shared/enum/pre-purchase-order.enum';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { Model, Types, UpdateQuery } from 'mongoose';
import { JobsService } from 'src/modules/jobs/jobs.service';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';

@Injectable()
export class ApproveQuotationService {
  private readonly MAX_QUOTATION_NUMBER = 3;

  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<QuotationDocument>,
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    private readonly eventEmitter: EventEmitter2,
    private readonly jobsService: JobsService,
  ) {}

  async approveQuotation(
    id: string,
    approveQuotationDto: ApproveQuotationDto,
    user?: string,
  ): Promise<QuotationDocument> {
    try {
      const originalQuotation = await this.quotationModel
        .findById(id)
        .populate([
          {
            path: 'prePurchaseOrderId',
            model: 'PrePurchaseOrder',
            options: {
              lean: true,
              projection: {
                _id: 1,
                quotationIds: 1,
              },
            },
          },
        ])
        .lean<
          Omit<Quotation, 'prePurchaseOrderId'> & {
            prePurchaseOrderId: {
              _id: Types.ObjectId;
              quotationIds: Array<string>;
            };
          }
        >();

      if (!originalQuotation) throw new NotFoundException('Quotation not found');

      if (originalQuotation.status === QuotationStatus.APPROVED) {
        throw new BadRequestException('Quotation already approved');
      }

      const updateQuery: UpdateQuery<Quotation> = {};

      const originalStatus = originalQuotation.status as QuotationStatus;

      // Update status
      if (approveQuotationDto.status === QuotationStatus.APPROVED) {
        if (!user) {
          throw new UnauthorizedException('User token not found');
        }

        if (!approveQuotationDto.justificationForApproval) {
          throw new BadRequestException('JUSTIFICATION_FOR_APPROVAL_IS_REQUIRED');
        }

        if (
          originalQuotation.prePurchaseOrderId.quotationIds.length < this.MAX_QUOTATION_NUMBER &&
          !approveQuotationDto.insufficientQuotesJustification
        ) {
          throw new BadRequestException('INSUFFICIENT_QUOTES_JUSTIFICATION_IS_REQUIRED');
        }

        updateQuery.status = QuotationStatus.APPROVED;
        updateQuery.approvalDate = new Date();
        updateQuery.approvalBy = new Types.ObjectId(user);
        updateQuery.justificationForApproval = approveQuotationDto.justificationForApproval;
        updateQuery.insufficientQuotesJustification =
          approveQuotationDto.insufficientQuotesJustification;

        if (!updateQuery.$unset) updateQuery.$unset = {};
        updateQuery.$unset.rejectionReason = '';
        updateQuery.$unset.rejectionBy = '';
        updateQuery.$unset.rejectionDate = '';

        // this.eventEmitter.emit('quotation-approved', originalQuotation._id.toString(), user);

        this.jobsService.dispatch(JobType.QUOTATION_APPROVED, {
          quotationId: originalQuotation._id.toString(),
          prePurchaseOrderId: originalQuotation.prePurchaseOrderId._id.toString(),
          userId: user,
          createConsolidatedOrder: approveQuotationDto.createConsolidatedOrder ?? false,
        });
      }

      const updatedQuotation = await this.quotationModel.findByIdAndUpdate(id, updateQuery, {
        new: true,
      });

      // Change pre order status to quoted only when the quotation is approved on database
      if (
        originalStatus !== QuotationStatus.APPROVED &&
        updatedQuotation.status === QuotationStatus.APPROVED
      ) {
        await this.prePurchaseOrderModel.findByIdAndUpdate(
          updatedQuotation.prePurchaseOrderId,
          {
            status: PrePurchaseOrderStatus.QUOTED,
            approvalDate: new Date(),
            approvalBy: new Types.ObjectId(user),
          },
          { new: true },
        );

        await this.jobsService.dispatch(JobType.PRE_PURCHASE_ORDER_HISTORY, {
          entityId: updatedQuotation.prePurchaseOrderId,
          entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
          userId: user,
          type: HistoryType.EDITION,
          status: HistoryStatus.SUCCESS,
          event: 'PRE_PURCHASE_ORDER_QUOTED',
        });
      }

      return updatedQuotation;
    } catch (e) {
      throw new BadRequestException(e);
    }
  }

  async checkIfPrePurchaseOrderHasMaxQuotations(prePurchaseOrderId: string): Promise<void> {
    try {
      const quotations = await this.quotationModel.countDocuments({ prePurchaseOrderId }).exec();

      if (quotations <= this.MAX_QUOTATION_NUMBER) {
        throw new BadRequestException('MAXIMUM_NUMBER_OF_QUOTATIONS_REACHED');
      }
    } catch (e) {
      throw new BadRequestException(e);
    }
  }
}
