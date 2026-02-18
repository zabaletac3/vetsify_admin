import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { v4 as uuidv4 } from 'uuid';

import { PAYMENT_SYNC_JOB, PAYMENT_QUEUE } from '../constants/payment-queue';
import { SyncPaymentsDto } from '../dto/sync-payments.dto';

@Injectable()
export class PaymentSyncProducerService {
  constructor(@InjectQueue(PAYMENT_QUEUE) private readonly paymentQueue: Queue) {}

  async execute(payload: SyncPaymentsDto, userId: string) {
    try {
      const processId = uuidv4();

      console.log('PROCESS ID: ', processId);

      // await new Promise((resolve) => setTimeout(resolve, 10000));

      const job = await this.paymentQueue.add(
        PAYMENT_SYNC_JOB,
        {
          ...payload,
          userId,
          processId,
        },
        {
          attempts: 3,
          backoff: 5000,
          removeOnComplete: true,
        },
      );

      return {
        success: true,
        processId: processId,
        jobId: job.id,
      };
    } catch (e) {
      throw new BadRequestException(e);
    }
  }
}
