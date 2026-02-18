import { ApiProperty } from '@nestjs/swagger';

export class PositionFilterDto {
  @ApiProperty({ type: String, required: false, example: '682b76e69a961be3f38ab49d' })
  departmentId?: string;

  @ApiProperty({ type: String, required: false, example: '682b76e69a961be3f38ab49d' })
  areaId?: string;

  @ApiProperty({ type: Boolean, required: false, example: true })
  isActive?: boolean;
}
