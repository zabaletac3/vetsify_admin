import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateServiceDto } from './create-service.dto';

export class UpdateServiceDto extends OmitType(PartialType(CreateServiceDto), [
  'code',
  'categoryServiceId',
  'companyId',
  'deletedAt',
]) {}
