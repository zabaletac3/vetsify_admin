import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Evaluation, EvaluationSchema } from '@shared/schemas/evaluation.schema';
import {
  EvaluationTemplate,
  EvaluationTemplateSchema,
} from '@shared/schemas/evaluation-template.schema';
import {
  EvaluationCriterion,
  EvaluationCriterionSchema,
} from '@shared/schemas/evaluation-criterion.schema';
import { EvaluationAudit, EvaluationAuditSchema } from '@shared/schemas/evaluation-audit.schema';
import { SharedModule } from '@shared/shared.module';
import { Supplier, SupplierSchema } from '@shared/schemas/supplier/supplier.schema';

import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';

import { EvaluationsService } from './evaluations.service';
import { EvaluationsCalculatorService } from './evaluations-calculator.service';
import { EvaluationsAuditService } from './evaluations-audit.service';
import { EvaluationsEventsService } from './evaluations-events.service';
import { EvaluationsController } from './evaluations.controller';
import { TemplatesController } from './templates.controller';
import { TemplatesService } from './templates.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Evaluation.name, schema: EvaluationSchema },
      { name: EvaluationTemplate.name, schema: EvaluationTemplateSchema },
      { name: EvaluationCriterion.name, schema: EvaluationCriterionSchema },
      { name: EvaluationAudit.name, schema: EvaluationAuditSchema },
      { name: Supplier.name, schema: SupplierSchema },
    ]),
    EventEmitterModule,
    SharedModule,
    UsersModule,
    AuthModule,
  ],
  controllers: [EvaluationsController, TemplatesController],
  providers: [
    TemplatesService,
    EvaluationsService,
    EvaluationsCalculatorService,
    EvaluationsAuditService,
    EvaluationsEventsService,
    TemplatesService,
  ],
  exports: [
    TemplatesService,
    EvaluationsService,
    EvaluationsCalculatorService,
    EvaluationsAuditService,
    EvaluationsEventsService,
  ],
})
export class EvaluationsModule {}
