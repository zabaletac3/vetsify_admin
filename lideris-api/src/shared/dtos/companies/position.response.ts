import { CompanyDocument } from '@shared/schemas/company.schema';
import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

import { PermissionResponseDto } from '../permissions/permissions.dto';
import { AppResponseDto } from '../apps/app.dtos';

export class PositionResponseDto {
  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  _id: string;

  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  name: string;

  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  companyId: CompanyDocument;

  @ApiProperty({ type: String, required: true, example: '685c1e102bce2d949767dc7f' })
  description: string;

  permissions: PermissionResponseDto[] | Types.ObjectId[];

  @ApiProperty({ type: [AppResponseDto], required: true })
  apps: AppResponseDto[];
}
