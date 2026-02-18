import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JobType } from '@shared/constants/queue.constants';
import { HandleRequestReviewDto } from '@shared/dtos/quotes/quotations.dto';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { Quotation } from '@shared/schemas/quotation.schema';
import { Model, UpdateQuery } from 'mongoose';
import { JobsService } from 'src/modules/jobs/jobs.service';

@Injectable()
export class HandleRequestReviewService {
  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<Quotation>,
    @InjectModel(PurchaseRequest.name)
    private readonly purchaseRequestModel: Model<PurchaseRequest>,
    private readonly jobsService: JobsService,
  ) {}

  async execute(dto: HandleRequestReviewDto, userId: string) {
    const session = await this.quotationModel.startSession();

    session.startTransaction();

    try {
      const quotation = await this.quotationModel
        .findById(dto.quotationId, {
          _id: 1,
          status: 1,
          prePurchaseOrderId: 1,
        })
        .populate({
          path: 'prePurchaseOrderId',
          model: 'PrePurchaseOrder',
          options: {
            lean: true,
            projection: {
              _id: 1,
              status: 1,
              purchaseRequestId: 1,
            },
          },
        })
        .session(session)
        .lean<{
          _id: string;
          status: string;
          prePurchaseOrderId: { _id: string; status: string; purchaseRequestId: string };
        }>();

      if (!quotation) {
        throw new HttpException('QUOTATION_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const requestedReview = dto.action === QuotationStatus.REQUEST_REVIEW;
      const requestReviewDone = dto.action === QuotationStatus.REQUEST_REVIEW_DONE;

      // if (requestedReview && quotation.status !== QuotationStatus.APPROVED) {
      //   throw new HttpException('QUOTATION_NOT_APPROVED', HttpStatus.BAD_REQUEST);
      // }

      if (requestReviewDone && quotation.status !== QuotationStatus.REQUEST_REVIEW) {
        throw new HttpException('QUOTATION_NOT_REQUEST_REVIEW', HttpStatus.BAD_REQUEST);
      }

      const updateQueryQuotation: UpdateQuery<Quotation> = {};
      const updateQueryPurchaseRequest: UpdateQuery<PurchaseRequest> = {};

      if (requestedReview) {
        updateQueryQuotation.requestReviewBy = userId;
        updateQueryQuotation.requestReviewDate = new Date();
        updateQueryQuotation.requestReviewJustification = dto?.justificationForRequestReview;
        updateQueryQuotation.status = QuotationStatus.REQUEST_REVIEW;

        updateQueryPurchaseRequest.status = PurchaseRequestStatus.requestReview;
        updateQueryPurchaseRequest.quotationRequestReview = quotation._id;
        updateQueryPurchaseRequest.requestReviewJustification = dto?.justificationForRequestReview;
      }

      if (requestReviewDone) {
        updateQueryQuotation.requestReviewBy = userId;
        updateQueryQuotation.requestReviewDate = new Date();
        updateQueryQuotation.status = QuotationStatus.REQUEST_REVIEW_DONE;

        updateQueryPurchaseRequest.status = PurchaseRequestStatus.approved;
      }

      console.log('Before update', updateQueryQuotation);

      const quotationUpdated = await this.quotationModel
        .findByIdAndUpdate(dto.quotationId, updateQueryQuotation, {
          new: true,
          projection: { _id: 1, status: 1, requestReviewJustification: 1 },
        })
        .session(session)
        .lean();

      console.log('After update', quotationUpdated);

      const purchaseRequestUpdated = await this.purchaseRequestModel
        .findByIdAndUpdate(
          quotation.prePurchaseOrderId.purchaseRequestId,
          updateQueryPurchaseRequest,
          {
            new: true,
            projection: { _id: 1, status: 1, quotationRequestReview: 1 },
          },
        )
        .session(session)
        .lean();

      if (!purchaseRequestUpdated) {
        throw new HttpException('PURCHASE_REQUEST_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      session.commitTransaction();

      const message = requestedReview
        ? 'Quotation requested review successfully'
        : 'Quotation request review done successfully';

      const jobType = requestedReview
        ? JobType.PURCHASE_REQUEST_REQUEST_REVIEW
        : JobType.PURCHASE_REQUEST_REQUEST_REVIEW_DONE;

      this.jobsService.dispatch(jobType, {
        quotationId: dto.quotationId,
      });

      return {
        message,
        quotation: quotationUpdated,
        purchaseRequest: purchaseRequestUpdated,
      };
    } catch (e) {
      session.abortTransaction();
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
