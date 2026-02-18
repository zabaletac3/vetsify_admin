import { Process, Processor, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { ProcessStatus } from '@shared/schemas/quotation-process.schema';
import { OpenAPIProvider } from '@shared/providers/open-api.provider';
import {
  ItemPurchase,
  PurchaseRequest,
  PurchaseRequestDocument,
} from '@shared/schemas/purchase-request.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '@shared/schemas/product.schema';
import { Service } from '@shared/schemas/service.schema';
import { ItemSnapshot } from '@shared/schemas/quotation.schema';
import { ItemModel, ItemType } from '@shared/enum/quotations.enum';

import { QuotationGateway } from '../quotation-gateway/quotation-gateway.gateway';

import { QuotationJobData, QuotationProcessService } from './quotation-process.service';

@Processor('ai-processing')
export class AiProcessingProcessor {
  private readonly logger = new Logger(AiProcessingProcessor.name);

  constructor(
    private readonly quotationsProcessService: QuotationProcessService,
    private readonly quotationsGateway: QuotationGateway,
    private readonly openAPIProvider: OpenAPIProvider,
    @InjectModel(PurchaseRequest.name)
    private readonly purchaseRequestModel: Model<PurchaseRequestDocument>,
  ) {}

  /**
   * process the job from the queue
   */
  @Process({
    name: 'process-quotation',
    concurrency: 4,
  })
  async handleProcessQuotation(job: Job<QuotationJobData>) {
    const { processId, fileUrl, purchaseRequestId } = job.data;

    this.logger.log(`Starting processing for ${processId}`);

    const jobData: QuotationJobData = {
      processId,
      fileUrl,
      purchaseRequestId,
    };

    try {
      //  Update the status to PROCESSING
      await this.quotationsProcessService.updateProcessStatus(processId, ProcessStatus.PROCESSING);

      // Emit event to frontend via WebSocket
      this.quotationsGateway.emitProcessingStarted(processId);

      // 2. Update initial progress
      await this.updateProgress(job, processId, 10);

      // AI logic
      const aiResponse = await this.callAIService(fileUrl, processId, jobData);

      // Update progress to 90%
      await this.updateProgress(job, processId, 90);

      // Save the response in the database
      await this.quotationsProcessService.saveAIResponse(processId, aiResponse);

      //  progress completed
      await this.updateProgress(job, processId, 100);

      //  emit final result to frontend
      this.quotationsGateway.emitProcessingCompleted(processId, aiResponse);

      this.logger.log(`Processing completed for ${processId}`);

      console.log('AI RESPONSE', aiResponse);

      return aiResponse;
    } catch (error) {
      console.log('ERROR', error);
      this.logger.error(`Error processing ${processId}: ${error.message}`, error.stack);

      // Save the error in the database
      await this.quotationsProcessService.saveError(processId, error.message);

      // Emit error to frontend
      this.quotationsGateway.emitProcessingError(processId, error.message);
    }
  }

  /**
   * Call the AI service
   * @param fileUrl
   * @param processId
   * @param job
   * @returns
   */
  private async callAIService(
    fileUrl: string,
    processId: string,
    jobData: QuotationJobData,
  ): Promise<any> {
    this.logger.log(`Llamando al servicio de IA para ${processId}`);

    type PurchaseRequestPopulated = {
      _id: string;
      items: ItemPurchase[];
    };

    const items = await this.purchaseRequestModel
      .findById(jobData.purchaseRequestId, {
        _id: 1,
        items: 1,
      })
      .populate({
        path: 'items.idProduct',
        model: Product.name,
        select: 'name description lastPurchaseDate lastPurchasePrice images',
      })
      .populate({
        path: 'items.idService',
        model: Service.name,
        select: 'name description lastPurchaseDate lastPurchasePrice images',
      })
      .lean<PurchaseRequestPopulated>();

    const itemsMapped = await this.buildItems(items.items);

    const aiResponse = await this.openAPIProvider.processSupplierQuote(fileUrl, itemsMapped);

    this.quotationsGateway.emitProcessingCompleted(processId, aiResponse);

    return aiResponse;
  }

  private buildItems(itemPurchase: ItemPurchase[]): ItemSnapshot[] {
    const itemsMapped = itemPurchase.map((item: any): ItemSnapshot => {
      return {
        type: item.idProduct ? ItemType.PRODUCT : ItemType.SERVICE,
        itemId: item.idProduct?._id || item.idService?._id,
        name: item.idProduct?.name || item.idService?.name,
        description: item.idProduct?.description || item.idService?.description || '',
        snapshotDate: new Date(),
        unitPrice: item.idProduct?.price || item.idService?.price || 0,
        quantity: item.quantity || 0,
        subTotalPerItem: item.idProduct?.price || item.idService?.price * item.quantity || 0,
        images: item.idProduct?.images || item.idService?.images || [],
        itemModel: item.idProduct ? ItemModel.PRODUCT : ItemModel.SERVICE,
      };
    });

    return itemsMapped;
  }

  /**
   * Actualiza el progreso y lo reporta en el job
   */
  private async updateProgress(job: Job, processId: string, progress: number) {
    await job.progress(progress);
    await this.quotationsProcessService.updateProgress(processId, progress);
    this.quotationsGateway.emitProgressUpdate(processId, progress);
  }

  /**
   * Hook when the job is activated
   */
  @OnQueueActive()
  onActive(job: Job<QuotationJobData>) {
    this.logger.log(`Job ${job.id} activated for process ${job.data.processId}`);
  }

  /**
   * Hook when the job is completed
   */
  @OnQueueCompleted()
  onCompleted(job: Job<QuotationJobData>, result: any) {
    this.logger.log(`Job ${job.id} completed for process ${job.data.processId}`);
  }

  /**
   * Hook when the job fails
   */
  @OnQueueFailed()
  onFailed(job: Job<QuotationJobData>, error: Error) {
    this.logger.error(`Job ${job.id} failed for process ${job.data.processId}: ${error.message}`);
  }
}
