import { ApiProperty } from '@nestjs/swagger';
import { Permission } from '@shared/schemas/permission.schema';
import { Position } from '@shared/schemas/position.schema';

import { AppInPositionGroupDto } from './permission-position-group.dto';

export class UserWithPermissionsDto {
  @ApiProperty({
    description: 'ID of the user',
    example: '66b000000000000000000000',
  })
  _id: string;

  @ApiProperty({
    description: 'Name of the user',
    example: 'Juan Perez',
  })
  name: string;

  @ApiProperty({
    description: 'Email of the user',
    example: 'juan.perez@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'ID of the position',
    example: '66b000000000000000000000',
  })
  idPosition: string;

  @ApiProperty({
    description: 'Name of the position',
    example: 'users',
  })
  namePosition: string;

  @ApiProperty({
    description: 'Description of the position',
    example: 'users',
  })
  descriptionPosition: string;

  @ApiProperty({
    description: 'Applications associated with the position',
    type: [AppInPositionGroupDto],
  })
  permissions: AppInPositionGroupDto[];
}

export class ListUserWithPermissionsDto {
  @ApiProperty({
    description: 'ID of the user',
    example: '66b000000000000000000000',
  })
  _id: string;

  @ApiProperty({
    description: 'Name of the user',
    example: 'Juan Perez',
  })
  fullName: string;

  @ApiProperty({
    description: 'Email of the user',
    example: 'juan.perez@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Username of the user',
    example: 'juanperez',
  })
  userName: string;

  @ApiProperty({
    description: 'Permissions of the user',
    type: [Permission],
  })
  permissions: Permission[];

  @ApiProperty({
    description: 'Count of exceptions of the user',
    example: 1,
  })
  countExceptions: number;

  @ApiProperty({
    description: 'Position of the user',
    type: [Position],
  })
  position: Position[];
}

export class AppsWithExceptionsByUserDto {
  @ApiProperty({
    description: 'ID of the app',
    example: '66b000000000000000000000',
  })
  appId: string;

  @ApiProperty({
    description: 'Name of the app',
    example: 'Users',
  })
  appName: string;

  @ApiProperty({
    description: 'Description of the app',
    example: 'Users',
  })
  appDescription: string;

  @ApiProperty({
    description: 'Number of permissions of the app',
    example: 1,
  })
  numberOfExceptions: number;
}
