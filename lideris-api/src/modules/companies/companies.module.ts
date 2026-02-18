import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';
import { Area, AreaSchema } from '@shared/schemas/area.schema';
import { Parents, ParentsSchema } from '@shared/schemas/parents.schema';
import {
  HierarchicalLevel,
  HierarchicalLevelSchema,
} from '@shared/schemas/hierarchical-level.schema';
import { PermissionSchema, Permission } from '@shared/schemas/permission.schema';

import { UsersModule } from '../users/users.module';
import { AppsModule } from '../apps/apps.module';

import { CompaniesService } from './companies.service';
import { CompaniesController } from './companies.controller';
import { DepartmentsService } from './deparments.service';
import { PositionsService } from './positions.service';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Company.name, schema: CompanySchema },
      { name: Position.name, schema: PositionSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Parents.name, schema: ParentsSchema },
      { name: Area.name, schema: AreaSchema },
      { name: HierarchicalLevel.name, schema: HierarchicalLevelSchema },
      { name: Permission.name, schema: PermissionSchema },
    ]),
    UsersModule,
    AppsModule,
  ],
  controllers: [CompaniesController],
  providers: [CompaniesService, DepartmentsService, PositionsService],
  exports: [CompaniesService, DepartmentsService, PositionsService],
})
export class CompaniesModule {}
