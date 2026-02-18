import { Module } from '@nestjs/common';
import { ClinicalFormat, ClinicalFormatSchema } from '@shared/schemas/clinical-format.schema';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ClinicalFormatResponse,
  ClinicalFormatResponseSchema,
} from '@shared/schemas/clinical-format-response.schema';

import { ClinicalFormatsService } from './clinical-formats.service';
import { ClinicalFormatsController } from './clinical-formats.controller';
import { ClinicalFormatsResponseController } from './clinical-formats-response.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ClinicalFormat.name, schema: ClinicalFormatSchema },
      { name: ClinicalFormatResponse.name, schema: ClinicalFormatResponseSchema },
    ]),
  ],
  controllers: [ClinicalFormatsController, ClinicalFormatsResponseController],
  providers: [ClinicalFormatsService],
  exports: [ClinicalFormatsService],
})
export class ClinicalFormatsModule {}
