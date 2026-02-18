import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue, Processor, Process } from '@nestjs/bull';
import { Queue, Job } from 'bull';
import { InjectModel } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { ProductExtractionProvider } from '@shared/providers/product-extraction.provider';
import { Company } from '@shared/schemas/company.schema';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import {
  SupplierCategory,
  SupplierCategoryDocument,
} from '@shared/schemas/category-supplier.schema';

import { QueueProcessGateway } from '../queue-process/queue-process.gateway';

export class ExtractProductsDto {
  @ApiProperty({
    description: 'The URL of the file to extract products from',
    example: 'https://example.com/file.pdf',
  })
  fileUrl: string;

  @ApiProperty({
    description: 'The ID of the company to extract products from',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  companyId: string;

  @ApiProperty({
    description: 'The default type of the products to extract',
    example: PurchaseItemType.product,
  })
  defaultType?: PurchaseItemType;

  @ApiProperty({
    description: 'Whether to attach the file URL as a source',
    example: true,
  })
  attachFileUrlAsSource?: boolean;
}

@Processor('product-extraction')
@Injectable()
export class ProductExtractionService {
  constructor(
    private readonly productExtractionProvider: ProductExtractionProvider,
    @InjectModel(Company.name) private companyModel: Model<Company>,
    @InjectQueue('product-extraction') private readonly productExtractionQueue: Queue,
    private readonly queueProcessGateway: QueueProcessGateway,
    @InjectModel(SupplierCategory.name)
    private supplierCategoryModel: Model<SupplierCategoryDocument>,
  ) {}

  async extract(extractProductsDto: ExtractProductsDto): Promise<{ processId: string }> {
    try {
      const { fileUrl, companyId, defaultType, attachFileUrlAsSource } = extractProductsDto;

      const company = await this.companyModel.exists({ _id: companyId });

      if (!company) {
        throw new NotFoundException('COMPANY_NOT_FOUND');
      }

      // Generate UUID for this process
      const processId = uuidv4();

      // Enqueue job with processId
      await this.enqueueExtraction({
        ...extractProductsDto,
        processId,
      });

      // Emit that processing has started
      this.queueProcessGateway.emitProcessingStarted(processId);

      return { processId };
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  async enqueueExtraction(extractProductsDto: ExtractProductsDto & { processId?: string }) {
    console.log('🪲 Initializing extraction job', extractProductsDto);

    const job = await this.productExtractionQueue.add('extract-products', extractProductsDto, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: true,
      removeOnFail: false,
    });

    console.log('🪲 Job enqueued:', job.id, 'ProcessId:', extractProductsDto.processId);
  }

  @Process('extract-products')
  async handleExtraction(job: Job<ExtractProductsDto & { processId?: string }>) {
    console.log('🪲 Extraction job started', { jobId: job.id, processId: job.data.processId });

    const { fileUrl, companyId, defaultType, attachFileUrlAsSource, processId } = job.data;

    if (!processId) {
      const error = 'ProcessId is required';

      console.error('[ProductExtraction] Error:', error);
      throw new Error(error);
    }

    try {
      const exists = await this.companyModel.exists({ _id: companyId });

      if (!exists) {
        const error = 'COMPANY_NOT_FOUND';

        this.queueProcessGateway.emitProcessingError(processId, error);
        throw new NotFoundException(error);
      }

      // Pass event callbacks to provider for real-time updates
      const options = {
        defaultType,
        attachFileUrlAsSource,
        events: {
          onProgress: (progress: number, message?: string) => {
            this.queueProcessGateway.emitProgressUpdate(processId, progress);

            console.log(`[ProductExtraction] Progress ${progress}%: ${message || ''}`);
          },
          onStatusChange: (status: string, message?: string) => {
            console.log(`[ProductExtraction] Status: ${status} - ${message || ''}`);
          },
        },
      };

      const result = await this.productExtractionProvider.extractProducts(
        fileUrl,
        companyId,
        options,
      );

      // Emit completed event with full result including all products, jobId and processId
      this.queueProcessGateway.emitProcessingCompleted(processId, result, job.id);

      console.log('[ProductExtraction] Result:', {
        jobId: job.id,
        processId,
        companyId,
        count: result.length,
      });

      return result;
    } catch (error) {
      const errorMessage = error?.message || 'UNKNOWN_ERROR';

      this.queueProcessGateway.emitProcessingError(processId, errorMessage);
      throw error;
    }
  }
}
