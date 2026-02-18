import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { JobsService } from 'src/modules/jobs/jobs.service';
import { JobType } from '@shared/constants/queue.constants';

@Injectable()
export class HandleMultiPurchaseOrderService {
  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<QuotationDocument>,
    private readonly jobsService: JobsService,
  ) {}

  async generatePurchaseOrder(quotationId: string) {
    const quotation = await this.quotationModel
      .findById(quotationId)
      .populate([
        {
          path: 'companyId',
          model: 'Company',
          options: {
            lean: true,
            projection: {
              _id: 1,
              name: 1,
              parentCompany: 1,
            },
          },
        },
      ])
      .lean();

    if (!quotation) throw new Error('QUOTATION_NOT_FOUND');

    const job = await this.jobsService.dispatch(JobType.QUOTATION_APPROVED, {
      quotationId,
      prePurchaseOrderId: quotation.prePurchaseOrderId,
    });

    console.log('quotation', quotation);
    console.log('job', job);
  }

  //TODO: Esta tirando error
  //onModuleInit() {
  //  this.generatePurchaseOrder('697e2e80f4be68d011373da9');
  //}
}
