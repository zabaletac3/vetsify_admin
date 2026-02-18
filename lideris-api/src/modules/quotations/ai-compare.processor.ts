import { Process, Processor, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { OpenAPIProvider } from '@shared/providers/open-api.provider';

import { QuotationGateway } from '../quotation-gateway/quotation-gateway.gateway';

import { Quotations } from './process.type';

/**
 * Interface for the job data of the quotation comparison
 */
export interface QuotationComparisonJobData {
  comparisonProcessId: string;
  quotations: Quotations[];
}

/**
 * Quotation comparison processor using Bull Queue
 * Handles the asynchronous processing of multiple quotation comparisons
 */
@Processor('quotation-comparison')
export class QuotationComparisonProcessor {
  private readonly logger = new Logger(QuotationComparisonProcessor.name);

  constructor(
    private readonly openAPIProvider: OpenAPIProvider,
    private readonly quotationGateway: QuotationGateway,
  ) {}

  /**
   * Main process of quotation comparison
   * Concurrency 4: Allows processing up to 4 comparisons simultaneously
   */
  @Process({
    name: 'compare-quotations',
    concurrency: 4,
  })
  async handleCompareQuotations(job: Job<QuotationComparisonJobData>) {
    const start = new Date();
    const { comparisonProcessId, quotations } = job.data;

    this.logger.log('⚙️⚙️ Cotizaciones a comparar', quotations.length);

    this.logger.log('⚙️⚙️ COMPARISON PROCESS ID', comparisonProcessId);

    const aiResponse = await this.openAPIProvider.compareQuotations(quotations);

    this.logger.log('⚙️⚙️ AI RESPONSE', JSON.stringify(aiResponse));

    this.quotationGateway.emitComparisonCompleted(comparisonProcessId, aiResponse);

    const end = new Date();

    const totalMs = end.getTime() - start.getTime();
    const minutes = Math.floor(totalMs / 60000);
    const seconds = Math.floor((totalMs % 60000) / 1000);
    const milliseconds = totalMs % 1000;

    this.logger.log(
      `⚙️⚙️ Tiempo en el que se completó la comparación: ${minutes}m ${seconds}s ${milliseconds}ms`,
    );

    this.logger.log('⚙️⚙️ Cotizaciones comparadas', quotations);

    return aiResponse;
  }

  @OnQueueCompleted()
  onCompleted(job: Job<QuotationComparisonJobData>, result: any) {
    this.logger.log(`Job ${job.id} completed for process ${job.data.comparisonProcessId}`);
  }

  @OnQueueFailed()
  onFailed(job: Job<QuotationComparisonJobData>, error: Error) {
    this.logger.error(`Job ${job.id} failed for process ${job.data.comparisonProcessId}`);
  }
}
