import { PartialType } from '@nestjs/swagger';

import { Apps } from '../../schemas/apps.schema';

export class CreateAppstDto extends Apps {}

export class UpdateAppsDto extends PartialType(CreateAppstDto) {}

export class AppResponseDto extends Apps {
  _id: string;
}
