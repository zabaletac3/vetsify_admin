import { ApiProperty } from '@nestjs/swagger';

export default class ListModulesByCompanyDto {
  @ApiProperty({
    description: 'Company unique identifier id',
    example: '67f7f1210dc9f36cc8c0392d',
    required: true,
  })
  companyId: string;

  @ApiProperty({
    description: 'Module text, regex search',
    example: 'users-module',
    required: false,
  })
  module?: string;
}
