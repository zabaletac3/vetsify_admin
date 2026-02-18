import { ApiProperty } from '@nestjs/swagger';

import { ParentGroupDto } from './permission-app-group.dto';

// DTO of applications with their parents
export class AppInPositionGroupDto {
  @ApiProperty({
    description: 'ID of the application',
    example: '66b000000000000000000000',
  })
  idApp: string;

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
    description: 'Count of exceptions of the application',
    example: 1,
  })
  countExceptions: number;

  @ApiProperty({
    description: 'Parent groups associated with the application',
    type: [ParentGroupDto],
  })
  parents: ParentGroupDto[];
}

// DTO of positions with apps
export class PositionWithAppsGroupDto {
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
  apps: AppInPositionGroupDto[];
}
