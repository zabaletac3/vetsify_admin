import { OmitType, PartialType } from '@nestjs/swagger';
import { Service } from '@shared/schemas/service.schema';

/**
 * Query services dto
 * @extends PartialType of Service
 * @omit omit specific fields
 */
export class QueryServicesDto extends PartialType(
  OmitType(Service, ['categoryServiceId', 'deletedAt']),
) {}
