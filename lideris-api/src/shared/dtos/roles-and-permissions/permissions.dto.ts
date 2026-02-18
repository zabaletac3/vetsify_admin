import { ApiProperty } from '@nestjs/swagger';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

export class AddOrRemovePermissionsToPositionDto {
  @ApiProperty({
    description: 'The action to add or remove permissions from the position',
    type: String,
    enum: AddOrRemoveQuery,
    example: AddOrRemoveQuery.ADD,
  })
  action: AddOrRemoveQuery;

  @ApiProperty({
    description: 'The ID of the position to add or remove permissions from',
    type: String,
    example: '682e475c05514ceea72fac84',
  })
  positionId: string;

  @ApiProperty({
    description: 'The IDs of the permissions to add or remove from the position',
    type: [String],
    example: ['682e475c05514ceea72fac84', '682e475c05514ceea72fac84'],
  })
  permissions: string[];
}

export class AddOrRemovePermissionsToUserDto {
  @ApiProperty({
    description: 'The action to add or remove permissions from the user',
    type: String,
    enum: AddOrRemoveQuery,
    example: AddOrRemoveQuery.ADD,
  })
  action: AddOrRemoveQuery;

  @ApiProperty({
    description: 'The ID of the user to add or remove permissions from',
    type: String,
    example: '682e475c05514ceea72fac84',
  })
  userId: string;

  @ApiProperty({
    description: 'The IDs of the permissions to add or remove from the user',
    type: [String],
    example: ['682e475c05514ceea72fac84', '682e475c05514ceea72fac84'],
  })
  permissions: string[];
}
