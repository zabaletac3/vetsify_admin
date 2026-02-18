import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateWarehouseDto } from './create-warehouse.dto';

export class UpdateWarehouseDto extends OmitType(PartialType(CreateWarehouseDto), ['companyId']) {}
