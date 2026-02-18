import { ApiProperty } from '@nestjs/swagger';
import { CompanyDocument } from '@shared/schemas/company.schema';
import { IParentGroup } from '@shared/interfaces/interface-schemas/permissions-populate.interface';

import { PositionResponseDto } from '../companies/position.response';

export class PermissionsByAppAndPositionDto {
  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  companyId: string;

  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  appId: string;

  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  positionId: string;
}

export class AppsResponseDto {
  _id: string;
  name: string;
  description: string;
}

export class ParentResponseDto {
  _id: string;
  action: string;
  app: AppsResponseDto;
}

export class PermissionResponseDto {
  _id: string;
  companyId: CompanyDocument;
  action: string;
  parentId: ParentResponseDto;
  description: string;
}

export class AppsByCompanyResponseDto {
  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  _id: string;

  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  name: string;

  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  description: string;

  @ApiProperty({ type: Number, required: true, example: 10 })
  positionsCount: number;

  @ApiProperty({ type: Number, required: true, example: 10 })
  positionsWithPermissionsCount: number;

  @ApiProperty({ type: [PositionResponseDto], required: true })
  positions: PositionResponseDto[];

  @ApiProperty({ type: [PositionResponseDto], required: true })
  positionsWithPermissions: PositionResponseDto[];
}

export class ModulesWithPermissionsMaps {
  parentMap: Map<string, IParentGroup>;
  parentNamesMap: Map<string, string>;
}
