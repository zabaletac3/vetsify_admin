import { ApiProperty } from '@nestjs/swagger';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { Types } from 'mongoose';

export class AddOrRemovePermissionRoleDto {
  @ApiProperty({
    type: String,
    enum: AddOrRemoveQuery,
    required: true,
    example: AddOrRemoveQuery.ADD,
  })
  typeQuery: AddOrRemoveQuery;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  permissionId: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  roleId: string;
}

export class AddOrRemovePermissionToUserDto {
  @ApiProperty({
    type: String,
    enum: AddOrRemoveQuery,
    required: true,
    example: AddOrRemoveQuery.ADD,
  })
  typeQuery: AddOrRemoveQuery;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  permissionId: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  userId: string;
}
