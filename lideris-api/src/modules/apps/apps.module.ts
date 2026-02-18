import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Permission, PermissionSchema } from '@shared/schemas/permission.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';

import { UsersModule } from '../users/users.module';
import { Apps, AppsSchema } from '../../shared/schemas/apps.schema';
import { Parents, ParentsSchema } from '../../shared/schemas/parents.schema';

import { AppsController } from './apps.controller';
import { AppsService } from './apps.service';
import { ParentsService } from './parents.service';
import { ParentsController } from './parents.controller';
import { EventParent } from './event-parent';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Apps.name, schema: AppsSchema },
      { name: Parents.name, schema: ParentsSchema },
      { name: Permission.name, schema: PermissionSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
    UsersModule,
  ],
  controllers: [AppsController, ParentsController],
  providers: [AppsService, ParentsService, EventParent],
  exports: [AppsService, ParentsService],
})
export class AppsModule {}
