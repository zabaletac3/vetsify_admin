import { Module } from '@nestjs/common';
import {
  HistoryUserLogAudit,
  HistoryUserLogAuditSchema,
} from '@shared/schemas/history-user-log-audit.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '@shared/schemas/user.schema';

import { UsersModule } from '../users/users.module';

import { HistoryUserLogsService } from './history-user-logs.service';
import { HistoryUserLogsController } from './history-user-logs.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: HistoryUserLogAudit.name, schema: HistoryUserLogAuditSchema },
      { name: User.name, schema: UserSchema },
    ]),
    UsersModule,
  ],
  controllers: [HistoryUserLogsController],
  providers: [HistoryUserLogsService],
  exports: [HistoryUserLogsService],
})
export class HistoryUserLogsModule {}
