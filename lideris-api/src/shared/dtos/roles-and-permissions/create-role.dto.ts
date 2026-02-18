import { ApiProperty, PartialType } from '@nestjs/swagger';

export default class CreateRoleDto {
  @ApiProperty({ type: String, required: true, example: 'Admin' })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'Administrator role with full access' })
  description: string;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  deletedAt?: Date;
}
