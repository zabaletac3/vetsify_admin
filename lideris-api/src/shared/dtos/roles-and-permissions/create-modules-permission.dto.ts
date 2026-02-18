import { ApiProperty } from '@nestjs/swagger';

export default class CreateModulesPermissionDto {
  @ApiProperty({
    description: 'The module name',
    example: 'users-module',
  })
  key: string;
}
