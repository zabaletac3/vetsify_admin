import { InjectQueue } from '@nestjs/bull';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  QuotationProcess,
  ProcessStatus,
  QuotationProceesDto,
  QuotationCompareDto,
} from '@shared/schemas/quotation-process.schema';
import { Model } from 'mongoose';
import { Queue } from 'bull';
import { v4 as uuidv4 } from 'uuid';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { Quotation } from '@shared/schemas/quotation.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { PurchaseRequest, PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { Product } from '@shared/schemas/product.schema';
import { Service } from '@shared/schemas/service.schema';
import { QuotationStatus } from '@shared/enum/quotations.enum';

import { PrePurchaseResponse, Quotations } from './process.type';
import { QuotationComparisonJobData } from './ai-compare.processor';

export interface QuotationJobData {
  processId: string;
  fileUrl: string;
  purchaseRequestId: string;
}
export interface QuotationCompareJobData {
  processId: string;
  prePurchaseOrderId: string;
}

export type PrePurchaseOrderPopulated = PrePurchaseOrder & {
  quotationIds: Quotation[];
};

@Injectable()
export class QuotationProcessService {
  private readonly logger = new Logger(QuotationProcessService.name);

  constructor(
    @InjectModel(QuotationProcess.name)
    private quotationProcessModel: Model<QuotationProcess>,

    @InjectModel(PrePurchaseOrder.name)
    private prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,

    @InjectQueue('ai-processing')
    private aiProcessingQueue: Queue<QuotationJobData>,

    @InjectQueue('quotation-comparison')
    private quotationComparisonQueue: Queue<QuotationComparisonJobData>,

    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequestDocument>,
  ) {}

  /**
   * Queue the processing and create the initial record in the database
   */
  async enqueueProcessing(dto: QuotationProceesDto) {
    try {
      const processId = uuidv4();

      const processRecord = await this.quotationProcessModel.create({
        processId: processId,
        fileUrl: dto.url,
        status: ProcessStatus.PENDING,
        progress: 0,
      });

      const purchaseRequest = await this.purchaseRequestModel
        .findById(dto.purchaseRequestId, {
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
        .lean();

      // Add the job to the Bull queue
      const job = await this.aiProcessingQueue.add(
        'process-quotation',
        {
          processId: processId,
          fileUrl: dto.url,
          purchaseRequestId: dto.purchaseRequestId,
        },
        {
          attempts: 3, // Retry attempts
          backoff: {
            type: 'exponential',
            delay: 5000, // 5 seconds between retries
          },
          removeOnComplete: false, // keep the job when complete
          removeOnFail: false, // keep the job when fail
        },
      );

      return {
        processId: processRecord.processId,
        status: processRecord.status,
        jobId: job.id,
        purchaseRequest,
      };
    } catch (error) {
      console.log(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async enqueueCompareQuotations(quotationCompareJobData: QuotationCompareDto) {
    try {
      this.logger.log('⚙️⚙️ Inicio de comparacion de cotizaciones');

      const comparisonProcessId = uuidv4();

      this.logger.log('⚙️⚙️ Generando registro de proceso', comparisonProcessId);

      const prePurchaseOrder = await this.prePurchaseOrderModel
        .findById(quotationCompareJobData.prePurchaseOrderId, { _id: 1, quotationIds: 1 })
        .populate({
          path: 'quotationIds',
          model: Quotation.name,
          populate: {
            path: 'supplierId',
            model: Supplier.name,
          },
        })
        .lean<PrePurchaseResponse>();

      if (!prePurchaseOrder) {
        throw new HttpException('Pre purchase order not found', HttpStatus.NOT_FOUND);
      }

      this.logger.log('⚙️⚙️ Pre orden a comparar', prePurchaseOrder?._id);

      this.logger.log('⚙️⚙️ Todas las cotizaciones', prePurchaseOrder?.quotationIds?.length);

      const quotationsNotApproved = prePurchaseOrder.quotationIds.filter(
        (quotation) => quotation.status !== QuotationStatus.APPROVED,
      );

      this.logger.log('⚙️⚙️ Cotizaciones no aprobadas', quotationsNotApproved?.length);

      const job = await this.quotationComparisonQueue.add('compare-quotations', {
        comparisonProcessId: comparisonProcessId,
        quotations: quotationsNotApproved,
      });

      return {
        comparisonProcessId: comparisonProcessId,
        status: ProcessStatus.PENDING,
        jobId: job.id,
        prePurchaseOrder,
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update the process status in the database
   */
  async updateProcessStatus(
    processId: string,
    status: ProcessStatus,
    data?: Partial<QuotationProcess>,
  ) {
    try {
      const updateData: any = {
        status,
        ...data,
      };

      if (status === ProcessStatus.PROCESSING && !data?.startedAt) {
        updateData.startedAt = new Date();
      }

      if (status === ProcessStatus.COMPLETED || status === ProcessStatus.FAILED) {
        updateData.completedAt = new Date();
      }

      return this.quotationProcessModel.findOneAndUpdate({ processId }, updateData, { new: true });
    } catch (error) {
      this.logger.error(error);
    }
  }

  /**
   * Update the progress of the processing
   */
  async updateProgress(processId: string, progress: number) {
    try {
      return this.quotationProcessModel.findOneAndUpdate(
        { processId },
        { progress },
        { new: true },
      );
    } catch (error) {
      this.logger.error(error);
    }
  }

  /**
   * Save the AI response
   */
  async saveAIResponse(processId: string, aiResponse: any) {
    try {
      return this.quotationProcessModel.findOneAndUpdate(
        { processId },
        {
          aiResponse,
          status: ProcessStatus.COMPLETED,
          progress: 100,
          completedAt: new Date(),
        },
        { new: true, upsert: true },
      );
    } catch (error) {
      this.logger.error(error);
    }
  }

  /**
   * Save an error in the process
   */
  async saveError(processId: string, error: string) {
    try {
      return this.quotationProcessModel.findOneAndUpdate(
        { processId },
        {
          error,
          status: ProcessStatus.FAILED,
          completedAt: new Date(),
        },
        { new: true },
      );
    } catch (error) {
      this.logger.error(error);
    }
  }

  /**
   * Get the current status of a process
   */
  async getProcessStatus(processId: string) {
    try {
      const process = await this.quotationProcessModel.findOne({ processId }).lean();

      if (!process) {
        return new HttpException('Process not found', HttpStatus.NOT_FOUND);
      }

      return process;
    } catch (error) {
      this.logger.error(error);
    }
  }

  /**
   * Get the complete result if it is available
   */
  async getProcessResult(processId: string) {
    try {
      const process = await this.quotationProcessModel
        .findOne({
          processId,
          status: ProcessStatus.COMPLETED,
        })
        .lean();

      if (!process) {
        return new HttpException('Process not found', HttpStatus.NOT_FOUND);
      }

      return {
        processId: process.processId,
        status: process.status,
        aiResponse: process.aiResponse,
        completedAt: process.completedAt,
      };
    } catch (error) {
      this.logger.error(error);
    }
  }
}
