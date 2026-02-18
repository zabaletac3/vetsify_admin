import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { QueueProcessService } from './queue-process.service';
import { QueueProcessGateway } from './queue-process.gateway';

@Module({
  imports: [JwtModule],
  providers: [QueueProcessGateway, QueueProcessService],
  exports: [QueueProcessGateway],
})
export class QueueProcessModule {}
