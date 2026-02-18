import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { WithholdingService } from './services/withholding.service';
import {
  WithholdingTaxConcept,
  WithholdingTaxConceptSchema,
} from './schemas/withholding-tax-concept.schema';
import {
  WithholdingIcaConcept,
  IcaRetentionConceptSchema,
} from './schemas/withholding-ica-concept.schema';
import { WithholdingSeedService } from './services/withholding-seed.service';
import { WithholdingController } from './withholding.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WithholdingTaxConcept.name, schema: WithholdingTaxConceptSchema },
      { name: WithholdingIcaConcept.name, schema: IcaRetentionConceptSchema },
    ]),
  ],
  providers: [WithholdingService, WithholdingSeedService],
  exports: [WithholdingService],
  controllers: [WithholdingController],
})
export class WithholdingModule {}
