import { ApiProperty } from '@nestjs/swagger';
import { ParentName, ParentScope } from '@shared/enum/position.enum';
import { SchemaTypes, Types } from 'mongoose';

class ScopeFilterDto {
  @ApiProperty({ type: ParentName, required: true, example: 'suppliers' })
  parentName: ParentName;

  @ApiProperty({ type: String, enum: ParentScope, required: true, example: ParentScope.ALL })
  scope: ParentScope;
}

export class PositionScopeFilterDto {
  @ApiProperty({
    type: [ScopeFilterDto],
    required: true,
    example: [{ parentName: 'suppliers', scope: ParentScope.ALL }],
  })
  positionScopeFilter: ScopeFilterDto[];

  @ApiProperty({ type: SchemaTypes.ObjectId, required: true, example: '682b76e69a961be3f38ab49d' })
  companyId: string;

  // @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  departmentId?: string;

  //   @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  areaId?: string;
}
