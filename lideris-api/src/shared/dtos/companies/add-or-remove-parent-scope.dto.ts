import { ApiProperty } from '@nestjs/swagger';
import { ParentScope } from '@shared/enum/position.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

export default class AddOrRemoveParentScopeDto {
  @ApiProperty({ type: String, required: true, example: ParentScope.ALL })
  scope: ParentScope;

  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  parentId: string;

  @ApiProperty({
    type: String,
    enum: AddOrRemoveQuery,
    required: true,
    example: AddOrRemoveQuery.ADD,
  })
  action: AddOrRemoveQuery;
}
