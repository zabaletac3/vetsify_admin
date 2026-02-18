import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export default class AssignedRoleDto {
  @ApiProperty({
    description: 'The user id',
    example: new Types.ObjectId(),
  })
  userId: string;

  @ApiProperty({
    description: 'The role id',
    example: new Types.ObjectId(),
  })
  roleId: string;
}
