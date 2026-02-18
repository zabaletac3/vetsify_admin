import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  HierarchicalLevel,
  HierarchicalLevelSchema,
} from '@shared/schemas/hierarchical-level.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';

import { HierarchicalLevelsService } from './hierarchical-levels.service';
import { HierarchicalLevelsController } from './hierarchical-levels.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: HierarchicalLevel.name, schema: HierarchicalLevelSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
  ],
  providers: [HierarchicalLevelsService],
  controllers: [HierarchicalLevelsController],
})
export class HierarchicalLevelsModule {}
