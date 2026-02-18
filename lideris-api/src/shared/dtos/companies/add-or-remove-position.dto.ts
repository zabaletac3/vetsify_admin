import { ApiProperty } from '@nestjs/swagger';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

export default class AddOrRemovePositionDepartmentDto {
  @ApiProperty({
    description: 'Type of operation to perform',
    enum: AddOrRemoveQuery,
    example: AddOrRemoveQuery.ADD,
    required: true,
  })
  typeQuery: AddOrRemoveQuery;

  @ApiProperty({
    description: 'MongoDB ID of the position',
    example: '507f1f77bcf86cd799439011',
    type: String,
    required: true,
  })
  positionId: string;

  @ApiProperty({
    description: 'MongoDB ID of the department',
    example: '507f1f77bcf86cd799439012',
    type: String,
    required: true,
  })
  departmentId: string;
}
