import { OmitType, PartialType } from '@nestjs/swagger';

import CreatePermissionDto from './create-permission.dto';

export default class UpdatePermissionDto extends PartialType(
  OmitType(CreatePermissionDto, ['parentId']),
) {}
