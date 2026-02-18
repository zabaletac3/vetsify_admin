import { Module } from '@nestjs/common';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { Area, AreaSchema } from '@shared/schemas/area.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';
import { Document, DocumentSchema } from '@shared/schemas/document.schema';
import { ResendProvider } from '@shared/providers/resend.provider';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistorySchema,
} from '@shared/schemas/purchase-work-flow-history.schema';
import {
  StatusChangeHistory,
  StatusChangeHistorySchema,
} from '@shared/schemas/status-change-history.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import {
  HierarchicalLevel,
  HierarchicalLevelSchema,
} from '@shared/schemas/hierarchical-level.schema';

import { CompaniesModule } from '../companies/companies.module';

import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { EmployeeEvent } from './employee.event';
import { PositionsController } from './positions.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Area.name, schema: AreaSchema },
      { name: Document.name, schema: DocumentSchema },
      { name: PurchaseWorkflowHistory.name, schema: PurchaseWorkflowHistorySchema },
      { name: StatusChangeHistory.name, schema: StatusChangeHistorySchema },
      { name: Position.name, schema: PositionSchema },
      { name: HierarchicalLevel.name, schema: HierarchicalLevelSchema },
    ]),
    CompaniesModule,
  ],
  providers: [EmployeesService, EmployeeEvent, ResendProvider],
  controllers: [EmployeesController, PositionsController],
})
export class HumanResourcesModule {}
