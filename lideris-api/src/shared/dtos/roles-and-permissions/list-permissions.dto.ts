import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export default class ListPermissionsDto {
  @ApiProperty({
    description: 'Resource name',
    example: 'update',
    required: false,
  })
  action?: string;

  @ApiProperty({
    description: 'Company id',
    example: new Types.ObjectId().toString(),
    required: true,
  })
  companyId: string;
}
