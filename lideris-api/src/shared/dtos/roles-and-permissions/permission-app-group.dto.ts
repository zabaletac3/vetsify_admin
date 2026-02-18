import { ApiProperty } from '@nestjs/swagger';

// Permission DTO
export class PermissionGroupDto {
  @ApiProperty({
    description: 'ID of the permission',
    example: '66b000000000000000000000',
  })
  permissionId: string;

  @ApiProperty({
    description: 'Description of the permission',
    example: 'Create a new user',
  })
  descriptionPermission: string;

  @ApiProperty({
    description: 'Action associated with the permission',
    example: 'create',
  })
  action: string;

  @ApiProperty({
    description: 'Status of the permission (active/inactive)',
    example: true,
    required: false,
  })
  status: boolean = true;

  @ApiProperty({
    description: 'Indicates if it is an exception',
    example: false,
    required: false,
  })
  isException: boolean = false;
}

// ParentGroup DTO
export class ParentGroupDto {
  @ApiProperty({
    description: 'ID of the parent group',
    example: '66b000000000000000000000',
  })
  parentId: string;

  @ApiProperty({
    description: 'Name of the parent group',
    example: 'users',
  })
  nameParent: string;

  @ApiProperty({
    description: 'List of permissions of the group',
    type: [PermissionGroupDto],
  })
  permissions: PermissionGroupDto[];
}

// Position DTO
export class PositionGroupDto {
  @ApiProperty({
    description: 'ID of the position',
    example: '66b000000000000000000000',
  })
  positionId: string;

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
    description: 'Parent groups associated',
    type: [ParentGroupDto],
  })
  parentGroup: ParentGroupDto[];
}

// App DTO principal
export class AppGroupDto {
  @ApiProperty({
    description: 'ID of the application',
    example: '66b000000000000000000000',
  })
  appId: string;

  @ApiProperty({
    description: 'Name of the application',
    example: 'users',
  })
  nameApp: string;

  @ApiProperty({
    description: 'Description of the application',
    example: 'users',
  })
  descriptionApp: string;

  @ApiProperty({
    description: 'Positions associated with the application',
    type: [PositionGroupDto],
  })
  positions: PositionGroupDto[];
}
