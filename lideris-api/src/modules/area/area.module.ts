import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Area, AreaSchema } from '@shared/schemas/area.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { Department, DepartmentSchema } from '@shared/schemas/deparment.schema';

import { UsersModule } from '../users/users.module';

import { AreaController } from './area.controller';
import { AreaService } from './area.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Area.name, schema: AreaSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
    UsersModule,
  ],
  controllers: [AreaController],
  providers: [AreaService],
  exports: [AreaService],
})
export class AreaModule {}
