import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateServiceCategoryDto } from './create-service-category.dto';

export class UpdateServiceCategoryDto extends OmitType(PartialType(CreateServiceCategoryDto), [
  'companyId',
  'deletedAt',
]) {}
