import { MAIN_QUEUE } from '@shared/constants/queue.constants';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { JobType } from '@shared/constants/queue.constants';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

import { CreatePrePurchaseOrderJob } from './pre-purchase-order/create-pre-purchase-order.job';
import { PurchaseOrderCreationProcessor } from './purchase-order/purchase-order-creation.processor';
import { HandlePrePurchaseOrderHistory } from './pre-purchase-order/handle-pre-purchase-order-history';
import { RejectPurchaseRequestJob } from './purchase-requests/reject-purchase-request.job';
import { CorrectionPurchaseRequestJob } from './purchase-requests/correction-purchase-request.job';
import { QuotationRequestReviewNotification } from './purchase-requests/quotation-request-review.notification';

@Processor(MAIN_QUEUE)
export class JobsProcessor extends WorkerHost {
  private readonly logger = new Logger(JobsProcessor.name);

  private readonly handlers: Record<string, (job: Job) => Promise<void>> = {
    [JobType.PURCHASE_REQUEST_APPROVED]: (job) => this.createPrePurchaseOrderJob.execute(job),
    [JobType.PURCHASE_REQUEST_REJECTED]: (job) => this.rejectPurchaseRequestJob.execute(job),
    [JobType.QUOTATION_APPROVED]: (job) => this.quotationApprovedJob.execute(job),
    [JobType.PRE_PURCHASE_ORDER_HISTORY]: (job) => this.handlePrePurchaseOrderHistory.execute(job),
    [JobType.PURCHASE_REQUEST_RETURNED_TO_CORRECTION]: (job) =>
      this.correctionPurchaseRequestJob.execute(job),
    [JobType.PURCHASE_REQUEST_REQUEST_REVIEW]: (job) =>
      this.quotationRequestReviewNotification.executeReviewRequest(job),
    [JobType.PURCHASE_REQUEST_REQUEST_REVIEW_DONE]: (job) =>
      this.quotationRequestReviewNotification.executeReviewDone(job),
  };

  constructor(
    private readonly createPrePurchaseOrderJob: CreatePrePurchaseOrderJob,
    private readonly rejectPurchaseRequestJob: RejectPurchaseRequestJob,
    private readonly quotationApprovedJob: PurchaseOrderCreationProcessor,
    private readonly handlePrePurchaseOrderHistory: HandlePrePurchaseOrderHistory,
    private readonly correctionPurchaseRequestJob: CorrectionPurchaseRequestJob,
    private readonly quotationRequestReviewNotification: QuotationRequestReviewNotification,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const handler = this.handlers[job.name];

    if (!handler) {
      this.logger.error(`Does not exist a handler for the job: ${job.name}`);

      return;
    }

    return await handler(job);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    this.logger.error(`❌ Error: ${job.id} (${job.name}): ${err.message}`);
  }
}
