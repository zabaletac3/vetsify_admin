import { OmitType, PartialType } from '@nestjs/swagger';
import { Area } from '@shared/schemas/area.schema';

export class CreateAreaDto extends Area {}

export class UpdateAreaDto extends PartialType(
  OmitType(CreateAreaDto, ['companyId', 'departmentId', 'deletedAt']),
) {}
