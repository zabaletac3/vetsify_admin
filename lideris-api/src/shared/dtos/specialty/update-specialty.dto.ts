import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateSpecialtyDto } from './create-specialty.dto';

export class UpdateSpecialtyDto extends OmitType(PartialType(CreateSpecialtyDto), [
  'companyId',
  'deletedAt',
]) {}
