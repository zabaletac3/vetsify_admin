import { ApiProperty } from '@nestjs/swagger';

export class UpdateEnumParameterDto {
  @ApiProperty({ type: String, required: false, example: 'description of the enum parameter' })
  description?: string;
}
