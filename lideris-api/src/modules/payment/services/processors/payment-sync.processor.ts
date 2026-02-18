import { Processor } from '@nestjs/bullmq';

// import { PaymentGateway } from "../payment.gateway";
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { WorkerHost } from '@nestjs/bullmq';
import { Duration } from 'luxon';

import { SyncPaymentsDto } from '../../dto/sync-payments.dto';
import { SyncPaymentsService } from '../sync-payments.service';
import { PAYMENT_QUEUE } from '../../constants/payment-queue';
import { PaymentGateway } from '../gateways/payment.gateway';

@Processor(PAYMENT_QUEUE)
export class PaymentSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(PaymentSyncProcessor.name);

  constructor(
    private readonly syncService: SyncPaymentsService,
    private readonly paymentGateway: PaymentGateway,
  ) {
    super();
  }

  async process(job: Job<SyncPaymentsDto & { userId: string; processId: string }>) {
    const { processId, userId, ...payload } = job.data;

    this.logger.log(`[Worker] Procesando job ${job.id} - ProcessId: ${processId}`);
    try {
      const startTime = Date.now();

      this.paymentGateway.emitProcessingStarted(processId);

      const result = await this.syncService.execute(payload, userId);

      const endTime = Date.now();
      const duration = Duration.fromMillis(endTime - startTime).toFormat("m 'm' s 's'");

      console.log('RESULTADO: ', JSON.stringify(result, null, 2));

      this.paymentGateway.emitProcessingCompleted(processId, result, job.id);

      this.logger.log(`[Worker] Job ${job.id} completado. Duración: ${duration}`);

      return result;
    } catch (error) {
      this.logger.error(`[Worker] Error en job ${job.id}: ${error}`);

      this.paymentGateway.emitProcessingError(processId, error || 'Error desconocido');

      throw error;
    }
  }
}
