import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateInventoryDto } from './create-inventory.dto';

export class UpdateInventoryDto extends OmitType(PartialType(CreateInventoryDto), [
  'productId',
  'warehouseId',
  'departmentId',
]) {}
