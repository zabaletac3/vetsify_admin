import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { JobType, MAIN_QUEUE } from '@shared/constants/queue.constants';
import { Queue } from 'bullmq';

@Injectable()
export class JobsService {
  constructor(@InjectQueue(MAIN_QUEUE) private readonly mainQueue: Queue) {}

  async dispatch(type: JobType, data: any) {
    await this.mainQueue.add(type, data, {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
      removeOnComplete: true,
    });
  }
}
