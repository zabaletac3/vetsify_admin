import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnumParameter, EnumParameterSchema } from '@shared/schemas/enum-parameter.schema';

import { UsersModule } from '../users/users.module';

import { EnumParameterController } from './enum-parameter.controller';
import { EnumParameterService } from './enum.parameter.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: EnumParameter.name, schema: EnumParameterSchema }]),
    UsersModule,
  ],
  controllers: [EnumParameterController],
  providers: [EnumParameterService],
  exports: [EnumParameterService],
})
export class EnumParameterModule {}
